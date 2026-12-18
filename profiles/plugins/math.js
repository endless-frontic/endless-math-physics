/**
 * 开关 3：自组织Skill。
 *
 * 开启后：
 * - 把本 bundle 的 `skills/` 目录注册成一个 Dsh skill provider；
 * - 在每个根 session 的第一次 model step 前注入 router skill（带实时库索引）；
 * - 记录 `skill` 工具的每次加载，供 `/rsi-skill usage|audit|evolve` 使用；
 * - `/rsi-skill` 提供状态、库列表、使用统计、审计和进化提案。
 *
 * 写盘边界：这个插件只写 `skills/`（由人或 agent 编辑）和
 * `$DSH_HOME/storages/dsh-rsi/`（usage / proposals），不碰 agent.md 或 preset。
 */

import fs from 'node:fs'
import path from 'node:path'
import {
  appendUsage,
  auditSkills,
  buildRouterText,
  computeStats,
  libraryDir,
  proposalDir,
  readUsage,
  scanSkills,
  stateDir,
  usageFile,
  writeProposal,
} from '../lib/skill-library.js'
import { markMounted, onChange, readSwitch } from '../../lib/switches.js'
import {
  profileRows,
  profilesFile,
  readProfiles,
  recordOutcome,
  recordTrigger,
} from '../lib/skill-profile.js'

export const name = 'rsi-skill'

const ROUTER_NAME = 'rsi-skill-router'
const SEARCH_TOOL = 'rsi_skill_search'
const BENCHMARKS = ['HorizonMath', 'ArxivMath', 'BrokenArxiv', 'PRL_Bench']

function isRootSession(session) {
  const header = session?.header
  if (header === undefined) return false
  if (header.parentSession !== undefined && header.parentSession !== null) return false
  if (header.origin === 'subagent') return false
  return (header.delegationDepth ?? 0) === 0
}

/**
 * Whether the model can call the `skill` tool in this agent's toolset.
 * DSH 0.3 Chat preset exposes only web tools; skip the router there.
 * A PTC root lists only `run_code` as its model entry but binds skills in
 * programs, so it counts as available.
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
    if (source?.kind === 'dsh-rsi-skill' && source?.name === ROUTER_NAME) return true
  }
  return false
}

function routerMessage(text) {
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: 'dsh-rsi-skill', form: 'instructions', name: ROUTER_NAME },
  }
}

// Bound delivery retries at the stop boundary so the same turn can continue
// without an indefinite steering loop.
const GATE_MAX_STEERS = 3
const CLAIM_VERDICTS = [
  /^(?:the|this) (?:claimed )?(?:statement|claim|conjecture|assertion|theorem)(?:,? as (?:stated|written),?)? is (?:true|false|incorrect|not true)\b(?!\s+(?:if|when|unless|provided|under|for)\b)/i,
  /^(?:true|false)(?:\s*[.!:]|$)/i,
  /^(?:but )?(?:I|we) (?:cannot|can't|could not|couldn't|am unable to|are unable to|was unable to|were unable to) (?:prove|establish|resolve|(?:honestly )?(?:give|present) a (?:complete|valid|general) proof)\b/i,
  /^this (?:refutes|disproves) (?:the|this) (?:statement|claim|conjecture|assertion|theorem)\b/i,
]

function gateMessage(text, name = 'deliverable-gate') {
  return {
    id: crypto.randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: 'dsh-rsi-skill', form: 'instructions', name },
  }
}

function textOfContent(content) {
  if (!Array.isArray(content)) return ''
  return content.filter(block => block?.type === 'text').map(block => block.text).join('\n').trim()
}

const HARBOR_CONTINUATION = 'Continue the task from the previous output limit within the original deadline.'

// The marker is ordinary user text in the event journal. Authenticate the
// actual headless invocation separately before inheriting any previous turn.
function harborResumeHost(sessionId) {
  const cli = process.argv.slice(2)
  if (cli.length !== 7 || cli[0] !== '--profile' || cli[1] !== 'headless' ||
      cli[2] !== '--patch' || cli[3] !== '/tmp/dsh-patch.yml' ||
      cli[4] !== '--session-id' || cli[5] !== sessionId || cli[6] !== HARBOR_CONTINUATION) return
  try {
    const parent = fs.readFileSync(`/proc/${process.ppid}/cmdline`, 'utf8').split('\0')
    if (!/^python3(?:\.\d+)?$/.test(path.basename(parent[0])) ||
        parent[1] !== '/tmp/pilot-supervisor.py' || parent[2] !== '--deadline' ||
        parent.lastIndexOf('--deadline') !== 2 || !/^\d{9,11}(?:\.\d+)?$/.test(parent[3])) return
    const deadline = Number(parent[3]) * 1000
    const prompt = fs.readFileSync('/tmp/dsh-prompt.txt', 'utf8')
    return { deadline, prompt }
  } catch {
    return
  }
}

function harborResumedTurn(session, turn, draft) {
  const closed = { prompt: '' }
  if (!Number.isSafeInteger(turn) || turn < 2) return closed
  const host = harborResumeHost(session.header.id)
  if (!host || !Number.isFinite(host.deadline) || host.deadline <= Date.now()) return closed
  const events = eventsOf(session)
  const starts = events.map((e, i) => e.type === 'turn/start' ? i : -1).filter(i => i >= 0)
  let reviewed = false
  let expectedTurn = turn
  for (let i = starts.length - 1; i >= 0; i--, expectedTurn--) {
    const start = events[starts[i]]
    if (start.data?.turn !== expectedTurn || !Number.isFinite(start.time)) return closed
    const slice = events.slice(starts[i] + 1, starts[i + 1] ?? events.length)
    const end = slice.find(e => e.type === 'turn/end')
    if (expectedTurn !== turn && (end?.data?.turn !== expectedTurn || end.data.reason?.kind !== 'max-tokens')) return closed
    const body = end ? slice.slice(0, slice.indexOf(end)) : slice
    const users = body.filter(e => e.type === 'user/message' && e.data?.source?.kind === 'user')
    if (users.length !== 1 || users[0].data.content?.length !== 1 || users[0].data.content[0].type !== 'text') return closed
    reviewed ||= body.some(e => e.type === 'user/message' && e.data?.source?.kind === 'dsh-rsi-skill' &&
      e.data.source.form === 'instructions' && e.data.source.name === 'claim-evidence-review')
    const text = users[0].data.content[0].text
    if (text === HARBOR_CONTINUATION) continue
    if (expectedTurn === turn || text !== host.prompt || gateContract(text) !== 'claim') return closed
    const stamp = /(?:^|\n)This attempt started at (\S+)\. Your deadline is (\S+)\.(?:\r?\n|$)/g
    const matches = [...text.matchAll(stamp)]
    if (matches.length !== 1) return closed
    const originalStart = Date.parse(matches[0][1])
    const printedDeadline = Date.parse(matches[0][2])
    if (!Number.isFinite(originalStart) || printedDeadline !== host.deadline ||
        originalStart > start.time || start.time >= host.deadline || Date.now() < start.time) return closed
    if (reviewed || !draft.answer || !draft.answer.trim()) return closed
    return { ...draft, prompt: text, startedAt: originalStart, reviewed, deadline: host.deadline }
  }
  return closed
}

function deliveryTurn(session, turn) {
  const events = eventsOf(session)
  const boundary = events.findLastIndex(event => event?.type === 'turn/start' && (turn === undefined || event.data.turn === turn))
  if (turn !== undefined && boundary === -1) return { prompt: '' }

  let prompt = ''
  let answer = ''
  let reviewed = false
  for (let index = boundary + 1; index < events.length; index += 1) {
    const event = events[index]
    if (event?.type === 'turn/end') break
    if (event?.type === 'user/message') {
      const source = event.data?.source
      if (source?.kind === 'dsh-rsi-skill' && source?.name === 'claim-evidence-review') reviewed = true
      const kind = source?.kind
      if (kind !== 'user' && !(boundary === -1 && kind === undefined)) continue
      prompt = textOfContent(event.data?.content)
      answer = ''
    } else if (event?.type === 'assistant/message') {
      answer = textOfContent(event.data?.message?.content ?? event.data?.content)
    }
  }
  const draft = { prompt, answer, reviewed, startedAt: events[boundary]?.time }
  return prompt === HARBOR_CONTINUATION ? harborResumedTurn(session, turn, draft) : draft
}

function gateContract(prompt) {
  if (prompt === '') return undefined
  if (/\bTask\/Basic\.lean\b/.test(prompt) && /\bLean\b/.test(prompt)) return 'lean'
  if (/^(?:\s*(?:please\s+)?(?:try\s+to\s+)?(?:prove\b|disprove\b|determine whether the (?:claim|statement)\b))/i.test(prompt) || /Try to prove the following statement/i.test(prompt)) return 'claim'
  return undefined
}

function remainingMinutes(prompt, startedAt) {
  const deadline = /deadline is (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?)/i.exec(prompt)
  if (deadline !== null) {
    const ms = Date.parse(deadline[1])
    if (Number.isFinite(ms)) return Math.round((ms - Date.now()) / 60_000)
  }
  const hours = /Time budget: you have up to \*\*([0-9.]+) hours?\*\*/i.exec(prompt)
    ?? /at the very most ([0-9.]+) hours?/i.exec(prompt)
    ?? /you have a ([0-9.]+)-hour budget/i.exec(prompt)
  if (hours !== null) {
    const total = Number.parseFloat(hours[1])
    if (Number.isFinite(total)) return Math.round(total * 60 - (Date.now() - startedAt) / 60_000)
  }
  return undefined
}

const LEAN_PLACEHOLDER = /\b(?:sorry|admit)\b/
const LEAN_SLOT_MARKER = /^\s*--\s+(CHECKPOINT|CLAIM)\s+([\w']+)\s+(BEGIN|END)\s*$/

function scanLeanDelivery(text) {
  const slots = []
  const lines = []
  const commentDelimiter = /\/-|-\//g
  const codeDelimiter = /\/-|--|"(?:[^"\\]|\\.)*"/g
  let depth = 0
  let activeSlot
  const source = text.split(/\r?\n/).map((line, index) => {
    const marker = depth === 0 ? LEAN_SLOT_MARKER.exec(line) : null
    if (marker?.[3] === 'BEGIN') {
      activeSlot = { kind: marker[1], name: marker[2], body: [], lines: [] }
    } else if (marker?.[3] === 'END') {
      if (activeSlot?.kind === marker[1] && activeSlot.name === marker[2]) slots.push(activeSlot)
      activeSlot = undefined
    }

    let offset = 0
    let code = ''
    while (offset < line.length) {
      const delimiter = depth === 0 ? codeDelimiter : commentDelimiter
      delimiter.lastIndex = offset
      const token = delimiter.exec(line)
      if (depth === 0) code += line.slice(offset, token?.index) + ' '
      if (token === null || token[0] === '--') break
      if (token[0] === '/-') depth += 1
      if (token[0] === '-/') depth -= 1
      offset = delimiter.lastIndex
    }
    if (activeSlot) activeSlot.body.push(code)
    if (LEAN_PLACEHOLDER.test(code)) {
      const number = index + 1
      lines.push(number)
      activeSlot?.lines.push(number)
    }
    return code
  }).join('\n')
  return { slots, lines, source }
}

function completeLeanSlot(slot) {
  const body = slot.body.join('\n').trim()
  return slot.lines.length === 0 && body !== '' && body !== 'by'
}

function leanGateNotice(cwd, prompt, minutes) {
  const file = path.join(cwd, 'Task/Basic.lean')
  const budget = minutes === undefined ? '' : ` About ${minutes} minutes remain.`
  let text
  try {
    text = fs.readFileSync(file, 'utf8')
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return `Delivery check failed: the required Lean submission ${file} is missing. Restore the task's source file and write the requested proof into it.${budget}`
    }
    return undefined
  }
  const { slots, lines, source } = scanLeanDelivery(text)
  const nextStep = 'Use the task\'s build command and check the submitted proof and its dependencies.'
  const checkpoints = slots.filter(slot => slot.kind === 'CHECKPOINT')
  if (/\bprove\s+either\s+one\b/i.test(prompt) && /`conj`/.test(prompt) && /`refuted`/.test(prompt)) {
    const openSlots = checkpoints.filter(slot => slot.name === 'conj' || slot.name === 'refuted')
    const distinctSlots = new Set(openSlots.map(slot => slot.name)).size === 2 && openSlots.length === 2
    const completeCount = openSlots.filter(completeLeanSlot).length
    if (distinctSlots && completeCount === 1 && openSlots.some(slot => slot.lines.length > 0)) return undefined
    let status = 'Neither official proof slot has a complete body.'
    if (!distinctSlots) status = 'Restore both original theorem declarations and their checkpoint markers.'
    else if (completeCount === 1) status = 'Restore the unused slot to its original placeholder.'
    else if (completeCount === 2) status = 'Both official slots look filled.'
    return [
      `Delivery check failed: ${status}`,
      'Choose the direction with a viable proof. Complete exactly one of the original `conj` and `refuted` slots and leave the other at its original `sorry`.',
      'Keep the statements and markers intact. The chosen proof must stand independently of the unused slot and any unfinished auxiliary lemma.',
      `Write checked steps into the submitted source. ${nextStep}${budget}`,
    ].join('\n')
  }

  const claims = slots.filter(slot => slot.kind === 'CLAIM')
  if (/\bprove\s+at\s+least\s+one\s+of\b/i.test(prompt) && claims.length === 2) {
    const claimLines = new Set(claims.flatMap(slot => slot.lines))
    if (claims.some(completeLeanSlot) && lines.every(line => claimLines.has(line))) return undefined
    return [
      'Delivery check failed: the construction needs a complete proof in at least one original claim slot, with no placeholders outside the claim bodies.',
      `Keep the unused claim at its placeholder if needed. ${nextStep}${budget}`,
    ].join('\n')
  }

  const claimName = /\bclaim slot\s*\(`([A-Za-z_]\w*)`\)/i.exec(prompt)?.[1]
  const missingClaim = slots.length === 0 && claimName !== undefined
    && !new RegExp(`^\\s*theorem\\s+${claimName}\\s*[:(]`, 'm').test(source)
  const required = checkpoints.length === 1 ? checkpoints[0] : undefined
  if (!missingClaim && (required ? completeLeanSlot(required) : lines.length === 0)) return undefined
  const shown = (required?.lines ?? lines).slice(0, 8).join(', ')
  const detail = shown === ''
    ? `needs the required proof${claimName === undefined ? '' : ` of \`${claimName}\``}`
    : `still contains sorry/admit at line(s) ${shown}`
  return [
    `Delivery check failed: ${file} ${detail}.`,
    'Write checked lemmas into the submitted source in the permitted locations. Try a different decomposition or a smaller verified case if the current route is stuck.',
    `${nextStep}${budget}`,
  ].join('\n')
}

function claimGateNotice(answer, minutes) {
  // The verdict is a deliverable in its own right.  Looking only at the last
  // few paragraphs caused a valid early ``FALSE`` (including a boxed LaTeX
  // verdict) to be rejected and the model to rewrite an already good answer.
  // Inspect the complete answer, while keeping the sentence-level patterns so
  // conditional observations such as ``false if ...`` do not satisfy the gate.
  let fence = ''
  const lines = answer.split(/\r?\n/).filter(line => {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (marker !== undefined) {
      if (fence === '') fence = marker
      else if (marker[0] === fence[0] && marker.length >= fence.length) fence = ''
      return false
    }
    return fence === '' && !/^\s*>/.test(line)
  })
  const hasVerdict = lines.some(line => line.split(/(?<=[.!?])[ \t]+(?=[A-Z*\\])/).some(sentence => {
    const text = sentence.trim()
      .replace(/^#{1,6}\s+|[*_]/g, '')
      .replace(/^(?:\\\[|\$\$?)\s*|\s*(?:\\\]|\$\$?)$/g, '')
      .replace(/^\\boxed\s*\{\s*(?:\\text\s*\{\s*)?/i, '')
      .replace(/\}\s*\}?\s*$/, '')
      .replace(/^(?:(?:(?:closing|explicit|final) )?(?:verdict|conclusion)\s*:\s*)?(?:(?:therefore|thus|hence|in conclusion)\s*,?\s+)?/i, '')
    const explicitInlineBox = /^(?:the computation gives|the (?:final )?verdict is) \$(?:\\boxed\s*\{\s*\\text\s*\{\s*(?:true|false)\s*\}\s*\})\$(?: for the (?:claim|statement))?\.?$/i.test(sentence.trim())
    return explicitInlineBox || CLAIM_VERDICTS.some(pattern => pattern.test(text))
  }))
  if (hasVerdict) return undefined
  const budget = minutes === undefined ? '' : ` About ${minutes} minutes remain.`
  return [
    'Delivery check failed: your response ended without an explicit verdict on the claim.',
    'Do not stop mid-thought. Before finishing, state in plain words one of these outcomes:',
    '- the statement is true, with the proof,',
    '- the statement is false, with the counterexample or the precise flaw, or',
    '- you cannot prove the statement as written, with the strongest verified partial result and why the gap remains.',
    `A long reasoning trace that stops without a closing verdict is scored as incomplete.${budget}`,
  ].join('\n')
}

// The core catalog's source entries drive history, UI and update detection.
// Shorten only the prose of a complete catalog owned entirely by this provider.
async function compactOwnedCatalog(decision, payload, catalogView) {
  const catalog = decision.messages.find(message => message.source?.kind === 'skill-catalog')
  const entries = catalog?.source.entries
  if (!catalogView || !Array.isArray(entries) || !entries.length || catalog.source.incomplete) return decision
  const resolved = await catalogView(payload.agent, payload.signal)
  if (!resolved?.complete) return decision
  const visible = resolved.skills.filter(skill => skill.invocation.modelInvocable)
  if (visible.length !== entries.length || visible.some(skill => skill.provider !== 'rsi-library')) return decision
  const names = new Set(visible.map(skill => skill.name))
  if (!entries.every(entry => names.has(entry.name))) return decision
  const text = `Available RSI skills: ${entries.map(entry => entry.name).join(', ')}. Follow the RSI router when selecting a method.`
  return {
    ...decision,
    messages: decision.messages.map(message => message === catalog
      ? { ...message, content: [{ type: 'text', text }] }
      : message),
  }
}

function candidateOf(skill) {
  return {
    name: skill.name,
    description: skill.description,
    ...(skill.whenToUse === '' ? {} : { whenToUse: skill.whenToUse }),
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'rsi',
    provider: 'rsi-library',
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
    },
  }
}

function definitionOf(skill, candidate, visibleSkills = scanSkills()) {
  return {
    name: skill.name,
    description: skill.description,
    ...(skill.whenToUse === '' ? {} : { whenToUse: skill.whenToUse }),
    invocation: candidate.invocation,
    source: 'rsi',
    provider: 'rsi-library',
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
    },
  }
}

function formatStatus(enabled, skills) {
  const lines = [
    `RSI 自组织Skill：${enabled ? '开启' : '关闭'}`,
    `库目录：${libraryDir()}`,
    `技能数：${skills.length}`,
    `状态目录：${stateDir()}`,
    `使用日志：${usageFile()}`,
    `技能档案：${profilesFile()}`,
    `进化提案：${proposalDir()}`,
    `Router：${skills.some(skill => skill.name === ROUTER_NAME) ? '已就绪' : '缺失'}`,
  ]
  return lines.join('\n')
}

function formatList(skills, filter) {
  const needle = filter.trim().toLowerCase()
  const selected = needle === ''
    ? skills
    : skills.filter(skill => `${skill.name} ${skill.description} ${skill.benchmarks.join(' ')} ${skill.tags.join(' ')}`.toLowerCase().includes(needle))
  const lines = [`技能库（${selected.length}/${skills.length}）：`]
  let category = ''
  for (const skill of selected) {
    if (skill.category !== category) {
      category = skill.category
      lines.push('', `## ${category}`)
    }
    const benchmarks = skill.benchmarks.length > 0 ? ` [${skill.benchmarks.join(', ')}]` : ''
    lines.push(`- \`${skill.name}\`${benchmarks} ${skill.description}`)
  }
  return lines.join('\n')
}

function formatUsage(stats, limit) {
  const lines = [
    `累计加载：${stats.totalLoads}；有加载的 session：${stats.sessions}`,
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
    `技能库审计：${audit.skills} 个技能，${audit.errors} 个错误，${audit.warnings} 个警告`,
    `分类：${audit.categories.join(', ')}`,
  ]
  if (audit.issues.length === 0) {
    lines.push('', '没有发现问题。')
  } else {
    lines.push('')
    for (const issue of audit.issues) {
      lines.push(`- **${issue.severity}** \`${issue.skill}\`：${issue.issue}`)
    }
  }
  return lines.join('\n')
}

function formatProfiles(data, name) {
  const rows = profileRows(data)
  if (name !== '') {
    const profile = data.profiles[name]
    if (profile === undefined) return `没有这个 skill 的档案：${name}`
    return [
      `技能档案：${profile.name}`,
      `分类：${profile.category}`,
      `benchmark：${(profile.benchmarks ?? []).join(', ') || '—'}`,
      `触发：${profile.triggered}；成功：${profile.succeeded}；失败：${profile.failed}`,
      `最近触发：${profile.lastTriggered === null ? 'never' : new Date(profile.lastTriggered).toISOString()}`,
      `最近结果：${profile.lastOutcome === null || profile.lastOutcome === undefined ? '—' : `${profile.lastOutcome.ok ? 'success' : 'failure'} @ ${new Date(profile.lastOutcome.at).toISOString()}`}`,
    ].join('\n')
  }
  const lines = [
    `技能档案（${rows.length}）：`,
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
    if (record?.kind !== 'load' || record.ok !== true || record.sessionId !== sessionId) continue
    if (typeof record.skill === 'string') seen.add(record.skill)
  }
  return [...seen]
}

function formatOutcome(result, ok) {
  const lines = [`已记录 ${ok ? '成功' : '失败'}：${result.touched.join(', ')}`]
  for (const name of result.touched) {
    const profile = result.data.profiles[name]
    if (profile !== undefined) {
      lines.push(`- \`${profile.name}\`：triggered ${profile.triggered}, succeeded ${profile.succeeded}, failed ${profile.failed}`)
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

function searchSkills(query, access, limit) {
  const tokens = query.toLowerCase().split(/[^\p{L}\p{N}_-]+/u).filter(token => token.length >= 2)
  const all = scanSkills()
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
      'RSI skill search: no matching skill.',
      `query: ${query === '' ? '(empty)' : query}`,
      `access: ${access === '' ? '(any)' : access}`,
      '',
      'Do not load a random skill. Use generic-research or proceed without a skill.',
    ].join('\n')
  }
  const lines = [
    `RSI skill search: ${results.length} metadata match(es); no body was loaded and no trigger was counted.`,
    `query: ${query === '' ? '(empty)' : query}`,
    `access: ${access === '' ? '(any)' : access}`,
    '',
  ]
  results.forEach((item, index) => {
    const access = item.access !== 'either' ? ` [${item.access}]` : ''
    lines.push(`${index + 1}. \`${item.name}\`${access} — ${item.description}`)
    if (item.whenToUse !== '') lines.push(`   when: ${item.whenToUse}`)
  })
  lines.push('')
  lines.push('Load at most one entry and 0-2 supports with the `skill` tool; only those loads count.')
  return lines.join('\n')
}

function createSearchTool(isEnabled, accessMode) {
  return {
    name: SEARCH_TOOL,
  description: 'Search RSI skill library metadata (name, description, whenToUse, access, tags) by query and access mode. Returns metadata only: it does not load a skill body and does not count as a skill trigger. Use it to shortlist before calling `skill`.',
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
    if (!isEnabled()) throw new Error('RSI self-organizing skill switch is off')
    const input = args !== null && typeof args === 'object' ? args : {}
    const query = typeof input.query === 'string' ? input.query.trim() : ''
    const rawAccess = typeof input.access === 'string' ? input.access : ''
    if (rawAccess !== '' && !['closed_book', 'open_book', 'either'].includes(rawAccess)) {
      throw new Error(`unknown access "${rawAccess}"`)
    }
    const access = accessMode === 'closed_book' ? 'closed_book' : rawAccess
    const rawLimit = Number.isFinite(input.limit) ? input.limit : 10
    const limit = Math.max(1, Math.min(20, Math.trunc(rawLimit)))
    const results = searchSkills(query, access, limit)
    return { text: formatSearch(results, query, access), results }
  },
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ enabled?: boolean }} [config]
 */
export function apply(ctx, config = {}) {
  markMounted('skill')

  let enabled = typeof config.enabled === 'boolean' ? config.enabled : readSwitch('skill')
  let accessMode = ['closed_book', 'open_book', 'either'].includes(config.access) ? config.access : 'closed_book'
  let control
  let watcher
  let watchTimer
  let catalogView

  ctx.logger?.info?.(`[dsh-rsi] 自组织Skill 已挂载（enabled=${enabled}, library=${libraryDir()}）`)

  ctx.inject(['skills', 'workingDirectory'], viewCtx => {
    const read = async (agent, signal) => {
      try {
        const cwd = await viewCtx.workingDirectory.ensure(agent, signal)
        return await viewCtx.skills.snapshot({ cwd, scope: agent, signal })
      } catch (error) {
        viewCtx.logger?.warn?.(`[dsh-rsi] retaining full skill catalog: ${error.message}`)
        return undefined
      }
    }
    catalogView = read
    viewCtx.effect(() => () => {
      if (catalogView === read) catalogView = undefined
    }, 'dsh-rsi: catalog view')
  })

  const invalidate = () => {
    try {
      control?.invalidate()
    } catch (error) {
      ctx.logger?.warn?.(`[dsh-rsi] skill catalog invalidate failed: ${error?.message ?? String(error)}`)
    }
  }

  // Serve the library only while the switch is on. The provider factory runs
  // synchronously during registration; list() re-checks the live switch.
  ctx.inject(['skills'], skillsCtx => {
    skillsCtx.effect(() => skillsCtx.skills.registerProvider(registration => {
      control = registration
      return {
        name: 'rsi-library',
        async list() {
          if (!enabled) return []
          return scanSkills()
            .filter(skill => accessMode !== 'closed_book' || skill.access !== 'open_book')
            .map(candidateOf)
        },
        async get(candidate) {
          if (!enabled) return undefined
          const file = candidate?.locator?.path
          if (typeof file !== 'string') return undefined
          try {
            const visibleSkills = accessMode === 'closed_book'
              ? scanSkills().filter(item => item.access !== 'open_book')
              : scanSkills()
            const skill = visibleSkills.find(item => item.path === file)
            if (skill === undefined) return undefined
            return definitionOf(skill, candidate, visibleSkills)
          } catch (error) {
            ctx.logger?.warn?.(`[dsh-rsi] skill load failed: ${error?.message ?? String(error)}`)
            return undefined
          }
        },
      }
    }), 'dsh-rsi: skill provider')
  })

  // Edits to skills/ must show up without a restart.
  try {
    watcher = fs.watch(libraryDir(), { recursive: true }, () => {
      if (watchTimer !== undefined) clearTimeout(watchTimer)
      watchTimer = setTimeout(() => {
        watchTimer = undefined
        invalidate()
      }, 250)
    })
  } catch (error) {
    ctx.logger?.warn?.(`[dsh-rsi] skills watch unavailable: ${error?.message ?? String(error)}`)
  }

  ctx.effect(() => () => {
    if (watchTimer !== undefined) clearTimeout(watchTimer)
    try {
      watcher?.close()
    } catch {
      // Already closed.
    }
  }, 'dsh-rsi: skill watcher')

  ctx.effect(() => onChange((id, value) => {
    if (id !== 'skill') return
    enabled = value
    syncSearchTool()
    invalidate()
    ctx.logger?.info?.(`[dsh-rsi] 自组织Skill 开关 -> ${value}`)
  }), 'dsh-rsi: skill switch')

  // Auto-load the router at the first model step of every new root session.
  // Re-inject after compaction if the router is no longer on the surface.
  ctx.on('agent/pre-step', async (payload, next) => {
    let decision = await next()
    if (!enabled || decision.kind === 'reject' || payload.signal?.aborted) return decision
    const session = payload.agent?.session
    if (!isRootSession(session)) return decision
    decision = await compactOwnedCatalog(decision, payload, catalogView)
    if (hasRouter(session) || payload.signal?.aborted) return decision
    if (!skillToolAvailable(ctx, payload.agent)) return decision
    const skills = scanSkills()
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
    recordTrigger([skill], exec.agent?.id)
    appendUsage({
      ts: Date.now(),
      sessionId: exec.agent?.id,
      kind: 'load',
      skill,
      ok: result?.isError === false,
    })
  })

  // A skill only counts as applied when the deliverable it promises passes
  // the task's acceptance check. On every stop, inspect the submitted file or
  // the closing verdict and steer the same turn when the check still fails.
  const gateStates = new Map()
  ctx.on('session/disposed', session => {
    gateStates.delete(session?.header?.id)
  })
  ctx.on('agent/turn-stopping', ({ agent, turn, signal }) => {
    if (!enabled || signal?.aborted) return
    const session = agent?.session
    if (!isRootSession(session)) return
    const { prompt, answer, reviewed, startedAt, deadline } = deliveryTurn(session, turn)
    const contract = gateContract(prompt)
    if (contract === undefined) return
    const sessionId = session.header.id
    const now = Date.now()
    let state = gateStates.get(sessionId)
    if (state === undefined || state.turn !== turn) {
      state = { turn, steers: 0, startedAt: startedAt ?? now }
      gateStates.set(sessionId, state)
    }
    if (state.steers >= GATE_MAX_STEERS) return
    const minutes = deadline === undefined ? remainingMinutes(prompt, state.startedAt)
      : Math.round((deadline - Date.now()) / 60_000)
    if (minutes !== undefined && minutes <= 5) return
    const notice = contract === 'lean'
      ? (session.header.cwd === undefined ? undefined : leanGateNotice(session.header.cwd, prompt, minutes))
      : claimGateNotice(answer, minutes)
    const review = contract === 'claim' && Boolean(answer?.trim()) && !reviewed && !state.reviewSent
    if (!review && notice === undefined) return
    try {
      if (review) {
        const message = 'Review the decisive inference in your draft once. For a proof, identify the step that yields the conclusion, state the result it uses precisely, and check its hypotheses and direction. For a disproof, verify that the witness satisfies the hypotheses and violates the conclusion. For a partial result, identify the exact remaining gap. Reuse verified work. Give the resulting argument and conclusion together in your final reply so it stands on its own.'
        agent.steer(gateMessage(message, 'claim-evidence-review'))
        state.reviewSent = true
      } else {
        agent.steer(gateMessage(notice))
      }
    } catch (error) {
      ctx.logger?.warn?.(`[dsh-rsi] delivery gate could not steer: ${error?.message ?? String(error)}`)
      return
    }
    state.steers += 1
    appendUsage({
      ts: now,
      sessionId,
      kind: 'deliverable-gate',
      skill: contract,
      ok: true,
    })
  })

  // Metadata-only search: the router can shortlist without loading a body, so
  // a preview never increments the skill's trigger count.
  // DSH 0.3 removed the per-step `when` option from tool registration, so the
  // tool is registered only while the switch is on.
  const searchTool = createSearchTool(() => enabled, accessMode)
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
          ctx.logger?.warn?.(`[dsh-rsi] skill search tool registration failed: ${error?.message ?? String(error)}`)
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
    }, 'dsh-rsi: skill search tool')
  })

  ctx.inject(['commands'], commandCtx => {
    commandCtx.effect(() => commandCtx.commands.register({
      name: 'rsi-skill',
      description: 'RSI skill library: status | list [query] | usage [n] | profiles [name] | outcome success|failure [skill ...] | audit | evolve',
      input: { hint: 'status' },
      handler: invocation => {
        const session = invocation.agent?.session
        if (!isRootSession(session)) {
          return { kind: 'error', text: '自组织Skill 命令只在根 session 可用。' }
        }
        const [subcommand = 'status', ...rest] = invocation.rawInput.trim().split(/\s+/).filter(Boolean)
        const skills = scanSkills()
        if (subcommand === 'status') {
          return { kind: 'success', text: formatStatus(enabled, skills) }
        }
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
          return { kind: 'success', text: formatProfiles(readProfiles(), rest[0] ?? '') }
        }
        if (subcommand === 'outcome') {
          const verdict = rest[0]
          if (verdict !== 'success' && verdict !== 'failure') {
            return { kind: 'error', text: '用法：/rsi-skill outcome success|failure [skill ...]' }
          }
          const explicit = rest.slice(1).filter(Boolean)
          const targets = explicit.length > 0
            ? explicit
            : loadedSkillsInSession(session.header.id)
          if (targets.length === 0) {
            return { kind: 'error', text: '本 session 还没有成功加载的 skill。可显式指定需要记录结果的 skill 名。' }
          }
          const result = recordOutcome(targets, verdict === 'success')
          if (result.touched.length === 0) {
            return { kind: 'error', text: `没有匹配的 skill：${targets.join(', ')}` }
          }
          return { kind: 'success', text: formatOutcome(result, verdict === 'success') }
        }
        if (subcommand === 'evolve') {
          const audit = auditSkills(skills)
          const stats = computeStats(readUsage())
          const proposal = writeProposal({ audit, stats })
          return {
            kind: 'success',
            text: `已生成进化提案：${proposal.file}\n\n${proposal.markdown.slice(0, 1200)}`,
          }
        }
        return {
          kind: 'error',
          text: '用法：/rsi-skill status | list [query] | usage [n] | profiles [name] | outcome success|failure [skill ...] | audit | evolve',
        }
      },
    }), 'dsh-rsi: rsi-skill command')
  })
}
