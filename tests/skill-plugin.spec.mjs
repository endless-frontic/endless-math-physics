/**
 * Headless test for the self-organizing skill plugin.
 *
 * It fakes the small Cordis surface the plugin uses, then verifies:
 * - the bundled provider exposes every SKILL.md (34 after the license cleanup);
 * - the router body contains the live index and no external group by default;
 * - the router is injected exactly once per root session;
 * - the /endless-skill command works and writes a proposal;
 * - configured external skill directories are listed read-only, bundled skills
 *   win duplicate names, the router adds a labelled trust-boundary group, and a
 *   missing directory is tolerated with a warning;
 * - invalid externalSkillDirs config values are warned about and ignored.
 * - the search tool is registered only while the switch is on and is withdrawn
 *   when the switch turns off (DSH 0.3 removed the `register` `when` option);
 * - the router is not injected for an agent without the `skill` tool (the
 *   0.3 Chat preset), but is still injected when a PTC root binds skills or
 *   when a 0.2 tool service has no `getAll` to inspect.
 *
 * Run: node tests/skill-plugin.spec.mjs
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const home = fs.mkdtempSync(path.join(os.tmpdir(), 'endless-math-physics-'))
process.env.DSH_HOME = home

const workspace = fs.mkdtempSync(path.join(os.tmpdir(), 'endless-external-'))
const externalLibrary = path.join(workspace, 'pack', 'library')
const missingDir = path.join(workspace, 'not-installed')
fs.mkdirSync(path.join(externalLibrary, 'knot-invariants'), { recursive: true })
fs.mkdirSync(path.join(externalLibrary, 'research-math-solver'), { recursive: true })
fs.writeFileSync(path.join(externalLibrary, 'knot-invariants', 'SKILL.md'), [
  '---',
  'name: knot-invariants',
  'description: "EXTERNAL card: compute and verify knot invariants."',
  'whenToUse: Use when a task asks for a knot invariant from the external pack.',
  'access: either',
  '---',
  '',
  '# knot-invariants',
  '',
  'EXTERNAL CARD BODY: compute a knot polynomial and verify the result.',
  '',
].join('\n'), 'utf8')
fs.writeFileSync(path.join(externalLibrary, 'research-math-solver', 'SKILL.md'), [
  '---',
  'name: research-math-solver',
  'description: "EXTERNAL DUPLICATE that must never win over the bundled skill."',
  'whenToUse: Duplicate probe for the bundled-wins rule.',
  'access: either',
  '---',
  '',
  '# research-math-solver (external duplicate)',
  '',
  'EXTERNAL DUPLICATE BODY: this body must not be served.',
  '',
].join('\n'), 'utf8')

const { apply } = await import('../plugins/skill.js')
const { writeSwitch } = await import('../lib/switches.js')

function createContext({ visibleTools = ['skill'], legacyTools = false } = {}) {
  const providers = []
  const commands = new Map()
  const listeners = new Map()
  const tools = []
  const disposers = []
  const warnings = []
  const defaultVisible = new Set(visibleTools)
  const ctx = {
    logger: { info: () => {}, warn: message => warnings.push(String(message)) },
    get(name) {
      if (name === 'tools') return ctx.tools
      if (name === 'skills') return ctx.skills
      if (name === 'commands') return ctx.commands
      return undefined
    },
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') disposers.push(dispose)
      return dispose
    },
    inject(names, callback) {
      callback(ctx)
    },
    on(event, handler) {
      if (!listeners.has(event)) listeners.set(event, [])
      listeners.get(event).push(handler)
    },
    skills: {
      registerProvider(factory) {
        providers.push(factory({ invalidate: () => {} }))
        return () => {}
      },
    },
    commands: {
      register(definition) {
        commands.set(definition.name, definition)
        return () => {}
      },
    },
    tools: {
      register(definition, ...rest) {
        assert.equal(rest.length, 0, 'DSH 0.3 tool registration takes no second argument')
        if (tools.some(item => item.name === definition.name)) {
          throw new Error(`duplicate tool: ${definition.name}`)
        }
        tools.push(definition)
        return () => {
          const index = tools.indexOf(definition)
          if (index !== -1) tools.splice(index, 1)
        }
      },
      ...(legacyTools ? {} : {
        get(name, agent) {
          const visible = agent?.visibleTools ?? defaultVisible
          if (!visible.has(name)) return undefined
          return tools.find(item => item.name === name) ?? { name }
        },
        getAll(agent) {
          const visible = agent?.visibleTools ?? defaultVisible
          return [...visible].map(name => tools.find(item => item.name === name) ?? { name })
        },
      }),
    },
  }
  return { ctx, providers, commands, listeners, tools, disposers, warnings }
}

const cleanup = []
try {
  // ---- Bundled-only installation ------------------------------------------
  const bundled = createContext()
  cleanup.push(bundled)
  apply(bundled.ctx, { enabled: true, access: 'either' })

  assert.equal(bundled.providers.length, 1, 'one skill provider')
  const provider = bundled.providers[0]
  assert.equal(provider.name, 'endless-library', 'provider identity')
  const candidates = await provider.list()
  assert.equal(candidates.length, 34, '34 bundled library skills')
  assert.equal(new Set(candidates.map(candidate => candidate.name)).size, 34, 'unique names')
  assert.equal(candidates.filter(candidate => candidate.metadata?.origin === 'external').length, 0, 'no external candidates by default')

  const routerCandidate = candidates.find(candidate => candidate.name === 'endless-skill-router')
  assert.ok(routerCandidate, 'router candidate present')
  const router = await provider.get(routerCandidate)
  assert.match(router.content, /### research mathematics/, 'router index substituted')
  assert.match(router.content, /### physics research/, 'all task-family groups in index')
  assert.ok(!router.content.includes('<!-- ENDLESS_LIBRARY_INDEX -->'), 'index marker is replaced')
  assert.ok(!router.content.includes('### external math/physics pack'), 'no external group without configuration')
  assert.ok(!router.content.includes('Trust boundary:'), 'no third-party trust note without configuration')

  assert.equal(bundled.tools.length, 1, 'one search tool')
  assert.equal(bundled.tools[0].name, 'endless_skill_search', 'metadata search tool')
  const search = await bundled.tools[0].execute({ query: 'construction optimization', limit: 5 })
  assert.ok(search.results.some(item => item.name === 'construction-and-search'), 'search finds construction skill')
  assert.ok(!('content' in search.results[0]), 'search returns metadata only')
  const closed = await bundled.tools[0].execute({ query: 'literature paper provenance', access: 'closed_book', limit: 10 })
  assert.ok(!closed.results.some(item => item.name === 'paper-and-literature-mining'), 'closed-book excludes open-book skills')
  const open = await bundled.tools[0].execute({ query: 'literature paper provenance', access: 'open_book', limit: 10 })
  assert.ok(open.results.some(item => item.name === 'paper-and-literature-mining'), 'open-book can use literature skill')
  const beforeLoad = path.join(home, 'storages', 'endless-math-physics', 'skill-profiles.json')
  assert.equal(fs.existsSync(beforeLoad), false, 'search does not create or count a profile')

  const session = {
    header: { id: 'test-session', origin: 'user', delegationDepth: 0 },
    events: [],
    surface: { nodes: [] },
  }
  const preStep = bundled.listeners.get('agent/pre-step')?.[0]
  assert.ok(preStep, 'pre-step listener registered')
  const decision = await preStep(
    { agent: { session }, signal: { aborted: false }, turn: 1, step: 1 },
    async () => ({ kind: 'enter', messages: [] }),
  )
  assert.equal(decision.kind, 'enter', '0.3 pre-step decision kind is preserved')
  const injected = decision.messages.filter(message => message.source?.kind === 'endless-math-physics-skill')
  assert.equal(injected.length, 1, 'router injected once')
  assert.equal(injected[0].role, 'user', 'router is a user message')

  session.events = [{ seq: 1, type: 'user/message', data: { source: injected[0].source, content: injected[0].content } }]
  session.surface = { nodes: [1] }
  const second = await preStep(
    { agent: { session }, signal: { aborted: false }, turn: 1, step: 2 },
    async () => ({ kind: 'enter', messages: [] }),
  )
  assert.equal(second.messages.length, 0, 'router not injected twice')

  // DSH 0.3 Chat preset exposes only web tools; the router must not tell the
  // model to call a missing `skill` tool.
  const chatSession = {
    header: { id: 'chat-session', origin: 'user', delegationDepth: 0 },
    events: [],
    surface: { nodes: [] },
  }
  const chatAgent = {
    id: 'chat-session',
    session: chatSession,
    visibleTools: new Set(['web_search', 'web_fetch']),
  }
  const chatDecision = await preStep(
    { agent: chatAgent, signal: { aborted: false }, turn: 1, step: 1 },
    async () => ({ kind: 'enter', messages: [] }),
  )
  assert.equal(chatDecision.messages.length, 0, 'router not injected without a skill tool')
  assert.equal(chatDecision.kind, 'enter', 'Chat decision kind is preserved')

  // A PTC root lists only run_code as its model entry, but binds `skill` inside
  // programs, so the router should still be injected there.
  const ptcSession = {
    header: { id: 'ptc-session', origin: 'user', delegationDepth: 0 },
    events: [],
    surface: { nodes: [] },
  }
  const ptcAgent = {
    id: 'ptc-session',
    session: ptcSession,
    visibleTools: new Set(['run_code']),
  }
  const ptcDecision = await preStep(
    { agent: ptcAgent, signal: { aborted: false }, turn: 1, step: 1 },
    async () => ({ kind: 'enter', messages: [] }),
  )
  const ptcInjected = ptcDecision.messages.filter(message => message.source?.kind === 'endless-math-physics-skill')
  assert.equal(ptcInjected.length, 1, 'router injected through a PTC root')

  // A 0.2 tool service without getAll keeps the previous router behavior.
  const legacy = createContext({ visibleTools: [], legacyTools: true })
  cleanup.push(legacy)
  apply(legacy.ctx, { enabled: true, access: 'either' })
  const legacySession = {
    header: { id: 'legacy-session', origin: 'user', delegationDepth: 0 },
    events: [],
    surface: { nodes: [] },
  }
  const legacyPreStep = legacy.listeners.get('agent/pre-step')?.[0]
  const legacyDecision = await legacyPreStep(
    { agent: { session: legacySession }, signal: { aborted: false }, turn: 1, step: 1 },
    async () => ({ kind: 'enter', messages: [] }),
  )
  const legacyInjected = legacyDecision.messages.filter(message => message.source?.kind === 'endless-math-physics-skill')
  assert.equal(legacyInjected.length, 1, 'router injected when the tool service has no getAll')

  const resultListener = bundled.listeners.get('tools/result')?.[0]
  assert.ok(resultListener, 'tools/result listener registered')
  resultListener(
    { name: 'skill', arguments: { name: 'research-math-solver' }, agent: { id: 'test-session' } },
    { isError: false },
  )

  const command = bundled.commands.get('endless-skill')
  assert.ok(command, '/endless-skill registered')
  const commandResults = new Map()
  for (const line of ['status', 'list research', 'usage 5', 'profiles', 'profiles research-math-solver', 'outcome success research-math-solver', 'audit', 'evolve']) {
    const result = await command.handler({ rawInput: line, agent: { session }, signal: { aborted: false } })
    commandResults.set(line, result)
    assert.equal(result.kind, 'success', `command ${line}`)
    assert.ok(result.text.length > 0, `command ${line} has text`)
  }
  const statusText = commandResults.get('status').text
  assert.match(statusText, /Bundled skills: 34/, 'status reports the bundled count')
  assert.match(statusText, /External skills: 0/, 'status reports the external count')
  assert.match(statusText, /Configured external dirs: none/, 'status reports no external configuration')
  assert.match(statusText, /Router: ready/, 'status reports the router')
  const usage = fs.readFileSync(path.join(home, 'storages', 'endless-math-physics', 'skill-usage.jsonl'), 'utf8')
  assert.match(usage, /research-math-solver/, 'usage log records the load')
  const profiles = JSON.parse(fs.readFileSync(path.join(home, 'storages', 'endless-math-physics', 'skill-profiles.json'), 'utf8'))
  assert.equal(profiles.profiles['research-math-solver'].triggered, 1, 'profile trigger count')
  assert.equal(profiles.profiles['research-math-solver'].succeeded, 1, 'profile success count')
  assert.equal(profiles.profiles['research-math-solver'].failed, 0, 'profile failure count')
  assert.ok(fs.readdirSync(path.join(home, 'storages', 'endless-math-physics', 'proposals')).length >= 1, 'proposal written')

  // ---- External pack bridge ----------------------------------------------
  const external = createContext()
  cleanup.push(external)
  apply(external.ctx, { enabled: true, access: 'either', externalSkillDirs: [externalLibrary, missingDir] })

  const externalProvider = external.providers[0]
  const externalCandidates = await externalProvider.list()
  assert.equal(externalCandidates.length, 35, '34 bundled + 1 unique external skill')
  assert.equal(new Set(externalCandidates.map(candidate => candidate.name)).size, 35, 'unique names')
  const externalCandidate = externalCandidates.find(candidate => candidate.name === 'knot-invariants')
  assert.ok(externalCandidate, 'external skill listed through the same provider')
  assert.equal(externalCandidate.metadata?.origin, 'external', 'external origin metadata')
  const duplicate = externalCandidates.find(candidate => candidate.name === 'research-math-solver')
  assert.ok(duplicate, 'bundled skill still listed when the external pack duplicates it')
  assert.equal(duplicate.metadata?.origin, 'bundled', 'bundled copy wins the duplicate name')
  assert.ok(!duplicate.description.includes('EXTERNAL DUPLICATE'), 'duplicate external description is not served')
  assert.match(duplicate.locator.path.replace(/\\/g, '/'), /skills\/math\/research-math-solver\/SKILL\.md$/, 'duplicate resolves to the bundled path')
  assert.ok(external.warnings.some(message => message.includes('research-math-solver') && message.includes('bundled skill with that name wins')), 'duplicate warning logged')
  assert.ok(external.warnings.some(message => message.includes('does not exist')), 'missing external dir warning logged')

  const externalDefinition = await externalProvider.get(externalCandidate)
  assert.match(externalDefinition.content, /EXTERNAL CARD BODY/, 'external body served read-only')
  assert.equal(externalDefinition.metadata?.origin, 'external', 'external definition metadata')

  const externalRouter = await externalProvider.get((await externalProvider.list()).find(candidate => candidate.name === 'endless-skill-router'))
  assert.match(externalRouter.content, /### external math\/physics pack \(not bundled\) \(1\)/, 'router index has the external group')
  assert.match(externalRouter.content, /Trust boundary: the entries below come from a third-party skill pack/, 'router text carries the trust boundary note')
  assert.ok(!externalRouter.content.includes('EXTERNAL DUPLICATE'), 'duplicate external card is not listed in the router')

  const externalSearch = await external.tools[0].execute({ query: 'knot invariant polynomial', limit: 5 })
  assert.ok(externalSearch.results.some(item => item.name === 'knot-invariants' && item.category === 'external'), 'search includes external skills')

  const externalCommand = external.commands.get('endless-skill')
  const externalStatus = await externalCommand.handler({ rawInput: 'status', agent: { session }, signal: { aborted: false } })
  assert.equal(externalStatus.kind, 'success')
  assert.match(externalStatus.text, /External skills: 1/, 'status counts loaded external skills')
  assert.match(externalStatus.text, /Configured external dirs: .*not-installed/, 'status reports configured external dirs')
  const externalList = await externalCommand.handler({ rawInput: 'list knot', agent: { session }, signal: { aborted: false } })
  assert.match(externalList.text, /knot-invariants.*\[external\]/, 'list marks external skills')

  // ---- Invalid configuration is warned about, never fatal -----------------
  const invalid = createContext()
  cleanup.push(invalid)
  apply(invalid.ctx, { enabled: true, access: 'either', externalSkillDirs: [42, '', 'relative/pack', missingDir] })
  const invalidCandidates = await invalid.providers[0].list()
  assert.equal(invalidCandidates.length, 34, 'invalid external config falls back to the bundled library')
  assert.ok(invalid.warnings.some(message => message.includes('not a string')), 'non-string entry warned about')
  assert.ok(invalid.warnings.some(message => message.includes('not an absolute path')), 'relative entry warned about')
  assert.ok(invalid.warnings.some(message => message.includes('does not exist')), 'missing directory still tolerated')

  // ---- Mis-typed externalSkillDirs ---------------------------------------
  const mistyped = createContext()
  cleanup.push(mistyped)
  apply(mistyped.ctx, { enabled: true, access: 'either', externalSkillDirs: 'not-an-array' })
  const mistypedCandidates = await mistyped.providers[0].list()
  assert.equal(mistypedCandidates.length, 34, 'non-array externalSkillDirs is ignored')
  assert.ok(mistyped.warnings.some(message => message.includes('must be an array')), 'non-array externalSkillDirs warned about')

  // ---- Switch-gated search tool registration -----------------------------
  writeSwitch('skill', false)
  const disabled = createContext()
  cleanup.push(disabled)
  apply(disabled.ctx, { access: 'either' })
  assert.equal(disabled.tools.length, 0, 'search tool not registered while the switch is off')
  const disabledPreStep = disabled.listeners.get('agent/pre-step')?.[0]
  const disabledDecision = await disabledPreStep(
    { agent: { session }, signal: { aborted: false }, turn: 1, step: 1 },
    async () => ({ kind: 'enter', messages: [] }),
  )
  assert.equal(disabledDecision.messages.length, 0, 'router not injected while the switch is off')

  writeSwitch('skill', true)
  assert.equal(disabled.tools.length, 1, 'search tool registered when the switch turns on')
  assert.equal(disabled.tools[0].name, 'endless_skill_search', 'registered search tool')
  writeSwitch('skill', false)
  assert.equal(disabled.tools.length, 0, 'search tool withdrawn when the switch turns off')
  writeSwitch('skill', true)
  assert.equal(disabled.tools.length, 1, 'search tool registered again after re-enabling')

  console.log('skill-plugin: ok')
} finally {
  for (const context of cleanup.reverse()) {
    for (const dispose of context.disposers.reverse()) dispose()
  }
  fs.rmSync(home, { recursive: true, force: true })
  fs.rmSync(workspace, { recursive: true, force: true })
}
