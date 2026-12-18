import { verifyLibrary } from '../profiles/lib/skill-library.js'
import { selection } from '../profiles/selection.js'
import { apply as math } from '../profiles/plugins/math.js'
import { apply as tcs } from '../profiles/plugins/tcs.js'
import { apply as prl } from '../profiles/plugins/prl.js'
/**
 * Self-organizing skill plugin.
 *
 * When the switch is on this plugin:
 * - registers the bundle's `skills/` directory as a DSH skill provider;
 * - optionally serves skill directories installed outside this package
 *   (`externalSkillDirs` config), read-only and separately labelled;
 * - injects the router skill (with a live library index) before the first model
 *   step of every root session;
 * - records every `skill` tool load for `/endless-skill usage|audit|evolve`;
 * - exposes `/endless-skill` for status, library listing, usage stats, audit,
 *   outcome recording, and evolution proposals.
 *
 * Write boundary: this plugin writes only `$DSH_HOME/storages/endless-math-physics/`
 * (usage, profiles, proposals). The bundled skill library is edited by a human or
 * an agent; configured external directories are read-only and never written.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  appendUsage,
  auditSkills,
  buildRouterText,
  computeStats,
  libraryDir,
  proposalDir,
  readUsage,
  scanExternalSkills,
  scanSkills,
  stateDir,
  usageFile,
  writeProposal,
} from '../lib/skill-library.js'
import { markMounted, onChange, readSwitch } from '../lib/switches.js'
import {
  profileRows,
  profilesFile,
  readProfiles,
  recordOutcome,
  recordTrigger,
} from '../lib/skill-profile.js'

export const name = 'endless-math-physics-skill'

const ROUTER_NAME = 'endless-skill-router'
const SOURCE_KIND = 'endless-math-physics-skill'
const PROVIDER_NAME = 'endless-library'
const SEARCH_TOOL = 'endless_skill_search'

function isRootSession(session) {
  const header = session?.header
  if (header === undefined) return false
  if (header.parentSession !== undefined && header.parentSession !== null) return false
  if (header.origin === 'subagent') return false
  return (header.delegationDepth ?? 0) === 0
}

/**
 * Whether the model can call the `skill` tool in this agent's toolset.
 *
 * DSH 0.3 agents such as the built-in Chat preset do not expose `skill`, so
 * injecting the router there would instruct the model to use a missing tool.
 * Older DSH releases without `tools.get`/`getAll` keep the previous behavior.
 * A PTC root exposes only `run_code` as a model entry while still binding the
 * skill tool inside programs, so it counts as available.
 */
function skillToolAvailable(ctx, agent) {
  let tools
  try {
    tools = typeof ctx?.get === 'function' ? ctx.get('tools') : ctx?.tools
  } catch {
    return true
  }
  if (tools === undefined || tools === null) return true
  if (typeof tools.get !== 'function' || typeof tools.getAll !== 'function') return true
  try {
    if (tools.get('skill', agent) !== undefined) return true
    return tools.getAll(agent).some(entry => entry?.name === 'run_code')
  } catch {
    // A missing or conflicting root cannot offer the skill tool this step.
    return false
  }
}

function eventsOf(session) {
  if (typeof session?.snapshotEvents === 'function') return session.snapshotEvents()
  if (Array.isArray(session?.events)) return session.events
  if (Array.isArray(session?.log)) return session.log
  return []
}

function surfaceSeqs(session) {
  const nodes = session?.surface?.nodes
  if (Array.isArray(nodes)) return [...nodes]
  return eventsOf(session)
    .filter(event => event?.type === 'user/message' || event?.type === 'assistant/message' || event?.type === 'tool/result')
    .map(event => event.seq)
}

function eventAt(session, seq) {
  if (typeof session?.eventAt === 'function') {
    try {
      return session.eventAt(seq)
    } catch {
      return undefined
    }
  }
  const events = eventsOf(session)
  const direct = events[seq]
  if (direct?.seq === seq) return direct
  return events.find(event => event?.seq === seq)
}

function hasRouter(session) {
  const visible = new Set(surfaceSeqs(session))
  for (const seq of visible) {
    const event = eventAt(session, seq)
    const source = event?.type === 'user/message' ? event.data?.source : undefined
    if (source?.kind === SOURCE_KIND && source?.name === ROUTER_NAME) return true
  }
  return false
}

function routerMessage(text) {
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: SOURCE_KIND, form: 'instructions', name: ROUTER_NAME },
  }
}

function candidateOf(skill) {
  return {
    name: skill.name,
    description: skill.description,
    ...(skill.whenToUse === '' ? {} : { whenToUse: skill.whenToUse }),
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'endless-math-physics',
    provider: PROVIDER_NAME,
    rank: 40,
    locator: { path: skill.path },
    metadata: {
      tags: skill.tags,
      benchmarks: skill.benchmarks,
      answerForm: skill.answerForm,
      evidenceStandard: skill.evidenceStandard,
      phase: skill.phase,
      access: skill.access,
      version: skill.version,
      maturity: skill.maturity,
      category: skill.category,
      origin: skill.origin ?? 'bundled',
    },
  }
}

function definitionOf(skill, candidate, visibleSkills) {
  return {
    name: skill.name,
    description: skill.description,
    ...(skill.whenToUse === '' ? {} : { whenToUse: skill.whenToUse }),
    invocation: candidate.invocation,
    source: 'endless-math-physics',
    provider: PROVIDER_NAME,
    path: skill.path,
    resourceBase: { kind: 'directory', path: skill.dir },
    content: skill.name === ROUTER_NAME ? buildRouterText(visibleSkills) : skill.content,
    metadata: {
      tags: skill.tags,
      benchmarks: skill.benchmarks,
      answerForm: skill.answerForm,
      evidenceStandard: skill.evidenceStandard,
      phase: skill.phase,
      access: skill.access,
      version: skill.version,
      maturity: skill.maturity,
      category: skill.category,
      origin: skill.origin ?? 'bundled',
    },
  }
}

function expandHome(value) {
  if (value === '~') return os.homedir()
  if (value.startsWith('~/') || value.startsWith('~\\')) return path.join(os.homedir(), value.slice(2))
  return value
}

/**
 * Validate and normalize the external skill directories from the plugin config.
 * Invalid entries are logged and ignored; the plugin keeps working with the
 * bundled library only.
 * @param {unknown} raw the `externalSkillDirs` config value
 * @param {(message: string) => void} warn warning sink
 * @returns {string[]} absolute, de-duplicated directory paths
 */
function resolveExternalDirs(raw, warn) {
  if (raw === undefined || raw === null) return []
  if (!Array.isArray(raw)) {
    warn('config.externalSkillDirs must be an array of strings; ignored')
    return []
  }
  const dirs = []
  for (const value of raw) {
    if (typeof value !== 'string') {
      warn(`config.externalSkillDirs entry ignored (not a string): ${String(value)}`)
      continue
    }
    const trimmed = value.trim()
    if (trimmed === '') continue
    const expanded = expandHome(trimmed)
    if (!path.isAbsolute(expanded)) {
      warn(`config.externalSkillDirs entry ignored (not an absolute path or ~/...): ${value}`)
      continue
    }
    const normalized = path.normalize(expanded)
    if (!dirs.includes(normalized)) dirs.push(normalized)
  }
  return dirs
}

function formatStatus(enabled, skills, externalDirs) {
  const bundled = skills.filter(skill => skill.origin !== 'external').length
  const external = skills.length - bundled
  const lines = [
    `Self-organizing skill: ${enabled ? 'on' : 'off'}`,
    `Library: ${libraryDir()}`,
    `Bundled skills: ${bundled}`,
    `External skills: ${external}`,
    `Configured external dirs: ${externalDirs.length === 0 ? 'none' : externalDirs.join(', ')}`,
    `State directory: ${stateDir()}`,
    `Usage log: ${usageFile()}`,
    `Profiles: ${profilesFile()}`,
    `Evolution proposals: ${proposalDir()}`,
    `Router: ${skills.some(skill => skill.name === ROUTER_NAME) ? 'ready' : 'missing'}`,
  ]
  return lines.join('\n')
}

function formatList(skills, filter) {
  const needle = filter.trim().toLowerCase()
  const selected = needle === ''
    ? skills
    : skills.filter(skill => `${skill.name} ${skill.description} ${skill.benchmarks.join(' ')} ${skill.tags.join(' ')}`.toLowerCase().includes(needle))
  const lines = [`Skill library (${selected.length}/${skills.length}):`]
  let category = ''
  for (const skill of selected) {
    if (skill.category !== category) {
      category = skill.category
      lines.push('', `## ${category === 'external' ? 'external (not bundled)' : category}`)
    }
    const benchmarks = skill.benchmarks.length > 0 ? ` [${skill.benchmarks.join(', ')}]` : ''
    const external = skill.origin === 'external' ? ' [external]' : ''
    lines.push(`- \`${skill.name}\`${benchmarks} ${skill.description}${external}`)
  }
  return lines.join('\n')
}

function formatUsage(stats, limit) {
  const lines = [
    `Total loads: ${stats.totalLoads}; sessions with loads: ${stats.sessions}`,
    '',
    '| skill | loads | errors | sessions | last used |',
    '|---|---:|---:|---:|---|',
  ]
  for (const item of stats.skills.slice(0, limit)) {
    const last = item.lastUsed === 0 ? 'never' : new Date(item.lastUsed).toISOString().slice(0, 16).replace('T', ' ')
    lines.push(`| \`${item.skill}\` | ${item.loads} | ${item.errors} | ${item.sessions} | ${last} |`)
  }
  if (stats.skills.length === 0) lines.push('| — | 0 | 0 | 0 | never |')
  return lines.join('\n')
}

function formatAudit(audit) {
  const lines = [
    `Library audit: ${audit.skills} skills, ${audit.errors} errors, ${audit.warnings} warnings`,
    `Categories: ${audit.categories.join(', ')}`,
  ]
  if (audit.issues.length === 0) {
    lines.push('', 'No problems found.')
  } else {
    lines.push('')
    for (const issue of audit.issues) {
      lines.push(`- **${issue.severity}** \`${issue.skill}\`: ${issue.issue}`)
    }
  }
  return lines.join('\n')
}

function formatProfiles(data, name) {
  const rows = profileRows(data)
  if (name !== '') {
    const profile = data.profiles[name]
    if (profile === undefined) return `No profile for skill: ${name}`
    return [
      `Skill profile: ${profile.name}`,
      `Category: ${profile.category}`,
      `Benchmarks: ${(profile.benchmarks ?? []).join(', ') || '—'}`,
      `Triggered: ${profile.triggered}; succeeded: ${profile.succeeded}; failed: ${profile.failed}`,
      `Last triggered: ${profile.lastTriggered === null ? 'never' : new Date(profile.lastTriggered).toISOString()}`,
      `Last outcome: ${profile.lastOutcome === null || profile.lastOutcome === undefined ? '—' : `${profile.lastOutcome.ok ? 'success' : 'failure'} @ ${new Date(profile.lastOutcome.at).toISOString()}`}`,
    ].join('\n')
  }
  const lines = [
    `Skill profiles (${rows.length}):`,
    '',
    '| skill | triggered | succeeded | failed | last triggered |',
    '|---|---:|---:|---:|---|',
  ]
  for (const profile of rows) {
    const last = profile.lastTriggered === null ? 'never' : new Date(profile.lastTriggered).toISOString().slice(0, 16).replace('T', ' ')
    lines.push(`| \`${profile.name}\` | ${profile.triggered} | ${profile.succeeded} | ${profile.failed} | ${last} |`)
  }
  return lines.join('\n')
}

function loadedSkillsInSession(sessionId) {
  const seen = new Set()
  for (const record of readUsage()) {
    if (record?.kind !== 'load' || record?.sessionId !== sessionId) continue
    if (typeof record.skill === 'string') seen.add(record.skill)
  }
  return [...seen]
}

function formatOutcome(result, ok) {
  const lines = [`Recorded ${ok ? 'success' : 'failure'} for: ${result.touched.join(', ')}`]
  for (const name of result.touched) {
    const profile = result.data.profiles[name]
    if (profile !== undefined) {
      lines.push(`- \`${profile.name}\`: triggered ${profile.triggered}, succeeded ${profile.succeeded}, failed ${profile.failed}`)
    }
  }
  return lines.join('\n')
}

function scoreSkill(skill, tokens) {
  let score = 0
  const name = skill.name.toLowerCase()
  const haystack = `${skill.name} ${skill.description} ${skill.whenToUse} ${skill.tags.join(' ')}`.toLowerCase()
  for (const token of tokens) {
    if (name === token) score += 10
    else if (name.includes(token)) score += 5
    else if (haystack.includes(token)) score += 2
  }
  if (skill.name === ROUTER_NAME) score -= 100
  return score
}

function searchSkills(query, access, limit, skills) {
  const tokens = query.toLowerCase().split(/[^\p{L}\p{N}_-]+/u).filter(token => token.length >= 2)
  const all = skills
    .filter(skill => skill.name !== ROUTER_NAME)
    .filter(skill => access !== 'closed_book' || skill.access !== 'open_book')
    .map(skill => ({ skill, score: scoreSkill(skill, tokens) }))
    .sort((a, b) => b.score - a.score || a.skill.name.localeCompare(b.skill.name))
  const results = all
    .filter(item => tokens.length === 0 || item.score > 0)
    .slice(0, limit)
    .map(item => ({
      name: item.skill.name,
      category: item.skill.category,
      description: item.skill.description,
      whenToUse: item.skill.whenToUse,
      access: item.skill.access,
      tags: item.skill.tags,
      answerForm: item.skill.answerForm,
      evidenceStandard: item.skill.evidenceStandard,
    }))
  return results
}

function formatSearch(results, query, access) {
  if (results.length === 0) {
    return [
      'Endless skill search: no matching skill.',
      `query: ${query === '' ? '(empty)' : query}`,
      `access: ${access === '' ? '(any)' : access}`,
      '',
      'Do not load a random skill. Use generic-research or proceed without a skill.',
    ].join('\n')
  }
  const lines = [
    `Endless skill search: ${results.length} metadata match(es); no body was loaded and no trigger was counted.`,
    `query: ${query === '' ? '(empty)' : query}`,
    `access: ${access === '' ? '(any)' : access}`,
    '',
  ]
  results.forEach((item, index) => {
    const access = item.access !== 'either' ? ` [${item.access}]` : ''
    const external = item.category === 'external' ? ' [external]' : ''
    lines.push(`${index + 1}. \`${item.name}\`${access}${external} — ${item.description}`)
    if (item.whenToUse !== '') lines.push(`   when: ${item.whenToUse}`)
  })
  lines.push('')
  lines.push('Load at most one entry and 0-2 supports with the `skill` tool; only those loads count.')
  return lines.join('\n')
}

function createSearchTool(isEnabled, accessMode, allSkills) {
  return {
    name: SEARCH_TOOL,
    description: 'Search the Endless Math Physics skill library metadata (name, description, whenToUse, access, tags) by query and access mode, including configured external pack skills. Returns metadata only: it does not load a skill body and does not count as a skill trigger. Use it to shortlist before calling `skill`.',
    parameters: {
      type: 'object',
      additionalProperties: false,
      properties: {
        query: { type: 'string', description: 'Task keywords: domain, answer form, tools, failure symptoms.' },
        access: { type: 'string', enum: ['closed_book', 'open_book', 'either'], description: 'Task access mode; closed_book excludes open_book-only skills.' },
        limit: { type: 'integer', minimum: 1, maximum: 20, description: 'Maximum results; default 10.' },
      },
    },
    output: {
      schema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          text: { type: 'string' },
          results: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              properties: {
                name: { type: 'string' },
                category: { type: 'string' },
                description: { type: 'string' },
                whenToUse: { type: 'string' },
                access: { type: 'string' },
                tags: { type: 'array', items: { type: 'string' } },
                answerForm: { type: 'string' },
                evidenceStandard: { type: 'string' },
              },
              required: ['name', 'category', 'description', 'whenToUse', 'access', 'tags', 'answerForm', 'evidenceStandard'],
            },
          },
        },
        required: ['text', 'results'],
      },
      render: (_args, value) => [{ type: 'text', text: value.text }],
    },
    async execute(args) {
      if (!isEnabled()) throw new Error('Endless Math Physics self-organizing skill switch is off')
      const input = args !== null && typeof args === 'object' ? args : {}
      const query = typeof input.query === 'string' ? input.query.trim() : ''
      const rawAccess = typeof input.access === 'string' ? input.access : ''
      if (rawAccess !== '' && !['closed_book', 'open_book', 'either'].includes(rawAccess)) {
        throw new Error(`unknown access "${rawAccess}"`)
      }
      const access = accessMode === 'closed_book' ? 'closed_book' : rawAccess
      const rawLimit = Number.isFinite(input.limit) ? input.limit : 10
      const limit = Math.max(1, Math.min(20, Math.trunc(rawLimit)))
      const results = searchSkills(query, access, limit, allSkills())
      return { text: formatSearch(results, query, access), results }
    },
  }
}

function commandUsage() {
  return 'Usage: /endless-skill status | list [query] | usage [n] | profiles [name] | outcome success|failure [skill ...] | audit | evolve'
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ enabled?: boolean, access?: 'closed_book' | 'open_book' | 'either', externalSkillDirs?: string[] }} [config]
 */
export function apply(ctx, config = {}) {
  const selected = selection()
  if (selected) {
    if (selected.mode === 'memory') return
    if (selected.suite !== 'prl') verifyLibrary()
    const start = { math, broken: math, tcs, prl }[selected.suite]
    return start(ctx, { ...config, enabled: true, access: 'closed_book' })
  }
  markMounted('skill')

  const logger = ctx.logger
  const warned = new Set()
  const warnOnce = (key, message) => {
    if (warned.has(key)) return
    warned.add(key)
    logger?.warn?.(`[endless-math-physics] ${message}`)
  }
  const externalDirs = resolveExternalDirs(config.externalSkillDirs, message => logger?.warn?.(`[endless-math-physics] ${message}`))

  let enabled = typeof config.enabled === 'boolean' ? config.enabled : readSwitch('skill')
  let accessMode = ['closed_book', 'open_book', 'either'].includes(config.access) ? config.access : 'closed_book'
  let control
  const watchers = []
  let watchTimer

  /** Bundled skills plus configured external-pack skills; bundled wins duplicate names. */
  const allSkills = () => {
    const bundled = scanSkills()
    if (externalDirs.length === 0) return bundled
    const external = scanExternalSkills(externalDirs, {
      warn: message => warnOnce(`external:${message}`, message),
    })
    if (external.length === 0) return bundled
    const seen = new Set(bundled.map(skill => skill.name))
    const merged = [...bundled]
    for (const skill of external) {
      if (seen.has(skill.name)) {
        warnOnce(`duplicate:${skill.name}:${skill.path}`, `external skill "${skill.name}" ignored: a bundled skill with that name wins`)
        continue
      }
      seen.add(skill.name)
      merged.push(skill)
    }
    return merged
  }

  logger?.info?.(`[endless-math-physics] self-organizing skill mounted (enabled=${enabled}, library=${libraryDir()}, externalDirs=${externalDirs.length})`)

  const invalidate = () => {
    try {
      control?.invalidate()
    } catch (error) {
      logger?.warn?.(`[endless-math-physics] skill catalog invalidate failed: ${error?.message ?? String(error)}`)
    }
  }

  const scheduleInvalidate = () => {
    if (watchTimer !== undefined) clearTimeout(watchTimer)
    watchTimer = setTimeout(() => {
      watchTimer = undefined
      invalidate()
    }, 250)
  }

  const watch = dir => {
    try {
      watchers.push(fs.watch(dir, { recursive: true }, scheduleInvalidate))
    } catch (error) {
      warnOnce(`watch:${dir}`, `skill watch unavailable for ${dir}: ${error?.message ?? String(error)}`)
    }
  }

  // Serve the library only while the switch is on. The provider factory runs
  // synchronously during registration; list() re-checks the live switch.
  ctx.inject(['skills'], skillsCtx => {
    skillsCtx.effect(() => skillsCtx.skills.registerProvider(registration => {
      control = registration
      return {
        name: PROVIDER_NAME,
        async list() {
          if (!enabled) return []
          return allSkills()
            .filter(skill => accessMode !== 'closed_book' || skill.access !== 'open_book')
            .map(candidateOf)
        },
        async get(candidate) {
          if (!enabled) return undefined
          const file = candidate?.locator?.path
          if (typeof file !== 'string') return undefined
          try {
            const visibleSkills = allSkills()
              .filter(skill => accessMode !== 'closed_book' || skill.access !== 'open_book')
            const skill = visibleSkills.find(item => item.path === file)
            if (skill === undefined) return undefined
            return definitionOf(skill, candidate, visibleSkills)
          } catch (error) {
            logger?.warn?.(`[endless-math-physics] skill load failed: ${error?.message ?? String(error)}`)
            return undefined
          }
        },
      }
    }), 'endless-math-physics: skill provider')
  })

  // Edits to the bundled library (and to every configured external directory
  // that exists) must show up without a restart.
  watch(libraryDir())
  for (const dir of externalDirs) {
    try {
      if (fs.statSync(dir).isDirectory()) watch(dir)
      else warnOnce(`watch:${dir}`, `external skill directory is not a directory and is not watched: ${dir}`)
    } catch {
      warnOnce(`watch:${dir}`, `external skill directory does not exist (not watched): ${dir}`)
    }
  }

  ctx.effect(() => () => {
    if (watchTimer !== undefined) clearTimeout(watchTimer)
    for (const watcher of watchers) {
      try {
        watcher.close()
      } catch {
        // Already closed.
      }
    }
  }, 'endless-math-physics: skill watcher')

  ctx.effect(() => onChange((id, value) => {
    if (id !== 'skill') return
    enabled = value
    syncSearchTool()
    invalidate()
    logger?.info?.(`[endless-math-physics] self-organizing skill switch -> ${value}`)
  }), 'endless-math-physics: skill switch')

  // Auto-load the router at the first model step of every new root session.
  // Re-inject after compaction if the router is no longer on the surface.
  ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next()
    if (!enabled || decision.kind === 'reject' || payload.signal?.aborted) return decision
    const session = payload.agent?.session
    if (!isRootSession(session) || hasRouter(session) || !skillToolAvailable(ctx, payload.agent)) return decision
    const skills = allSkills()
    if (skills.length === 0) return decision
    const visibleSkills = accessMode === 'closed_book'
      ? skills.filter(skill => skill.access !== 'open_book')
      : skills
    const text = buildRouterText(visibleSkills)
    appendUsage({
      ts: Date.now(),
      sessionId: session.header.id,
      kind: 'router-injected',
      skill: ROUTER_NAME,
      ok: true,
    })
    return { ...decision, messages: [...decision.messages, routerMessage(text)] }
  }, { prepend: true })

  // Record every successful/failed `skill` tool load for the evolution loop.
  ctx.on('tools/result', (exec, result) => {
    if (!enabled) return
    if (exec?.name !== 'skill') return
    let args = exec.arguments
    if (typeof args === 'string') {
      try {
        args = JSON.parse(args)
      } catch {
        return
      }
    }
    const skill = args?.name
    if (typeof skill !== 'string' || skill === '') return
    recordTrigger([skill], exec.agent?.id, allSkills())
    appendUsage({
      ts: Date.now(),
      sessionId: exec.agent?.id,
      kind: 'load',
      skill,
      ok: result?.isError === false,
    })
  })

  // Metadata-only search: the router can shortlist without loading a body, so
  // a preview never increments the skill's trigger count.
  // DSH 0.3 removed the per-step `when` option from tool registration, so the
  // tool is registered only while the switch is on and withdrawn when it turns
  // off instead of staying advertised behind an ignored condition.
  const searchTool = createSearchTool(() => enabled, accessMode, allSkills)
  let toolsService
  let disposeSearchTool
  const syncSearchTool = () => {
    if (toolsService === undefined) return
    if (enabled) {
      if (disposeSearchTool === undefined) {
        try {
          const dispose = toolsService.register(searchTool)
          disposeSearchTool = typeof dispose === 'function' ? dispose : () => {}
        } catch (error) {
          logger?.warn?.(`[endless-math-physics] skill search tool registration failed: ${error?.message ?? String(error)}`)
        }
      }
      return
    }
    if (disposeSearchTool !== undefined) {
      const dispose = disposeSearchTool
      disposeSearchTool = undefined
      try {
        dispose()
      } catch {
        // The tool scope is already gone.
      }
    }
  }
  ctx.inject(['tools'], toolsCtx => {
    toolsCtx.effect(() => {
      toolsService = toolsCtx.tools
      syncSearchTool()
      return () => {
        toolsService = undefined
        if (disposeSearchTool !== undefined) {
          const dispose = disposeSearchTool
          disposeSearchTool = undefined
          try {
            dispose()
          } catch {
            // The tool scope is already gone.
          }
        }
      }
    }, 'endless-math-physics: skill search tool')
  })

  ctx.inject(['commands'], commandCtx => {
    commandCtx.effect(() => commandCtx.commands.register({
      name: 'endless-skill',
      description: 'Skill library: status | list [query] | usage [n] | profiles [name] | outcome success|failure [skill ...] | audit | evolve',
      input: { hint: 'status' },
      handler: invocation => {
        const session = invocation.agent?.session
        if (!isRootSession(session)) {
          return { kind: 'error', text: 'The self-organizing skill command is available only in a root session.' }
        }
        const [subcommand = 'status', ...rest] = invocation.rawInput.trim().split(/\s+/).filter(Boolean)
        if (subcommand === 'status') {
          return { kind: 'success', text: formatStatus(enabled, allSkills(), externalDirs) }
        }
        const skills = allSkills()
        if (subcommand === 'list') {
          return { kind: 'success', text: formatList(skills, rest.join(' ')) }
        }
        if (subcommand === 'usage') {
          const limit = Math.max(1, Math.min(200, Number.parseInt(rest[0] ?? '20', 10) || 20))
          return { kind: 'success', text: formatUsage(computeStats(readUsage()), limit) }
        }
        if (subcommand === 'audit') {
          return { kind: 'success', text: formatAudit(auditSkills(skills)) }
        }
        if (subcommand === 'profiles') {
          return { kind: 'success', text: formatProfiles(readProfiles(skills), rest[0] ?? '') }
        }
        if (subcommand === 'outcome') {
          const verdict = rest[0]
          if (verdict !== 'success' && verdict !== 'failure') {
            return { kind: 'error', text: 'Usage: /endless-skill outcome success|failure [skill ...]' }
          }
          const explicit = rest.slice(1).filter(Boolean)
          const targets = explicit.length > 0
            ? explicit
            : loadedSkillsInSession(session.header.id)
          if (targets.length === 0) {
            return { kind: 'error', text: 'No skill loads recorded in this session; name the skills explicitly.' }
          }
          const result = recordOutcome(targets, verdict === 'success', skills)
          if (result.touched.length === 0) {
            return { kind: 'error', text: `No matching skill: ${targets.join(', ')}` }
          }
          return { kind: 'success', text: formatOutcome(result, verdict === 'success') }
        }
        if (subcommand === 'evolve') {
          const audit = auditSkills(skills)
          const stats = computeStats(readUsage())
          const proposal = writeProposal({ audit, stats, skills })
          return {
            kind: 'success',
            text: `Evolution proposal written: ${proposal.file}\n\n${proposal.markdown.slice(0, 1200)}`,
          }
        }
        return { kind: 'error', text: commandUsage() }
      },
    }), 'endless-math-physics: endless-skill command')
  })
}
