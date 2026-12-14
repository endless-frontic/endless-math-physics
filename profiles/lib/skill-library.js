import { createHash } from 'node:crypto'
/**
 * RSI skill library: scan SKILL.md files, build the router index, record usage,
 * audit the library, and write evolution proposals.
 *
 * The library lives in this bundle's `skills/` directory. The plugin serves it
 * through a Dsh skill provider, so a skill is available exactly while the
 * "鑷粍缁嘢kill" switch is on.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const LIBRARY_DIR = process.env.ENDLESS_V12_SKILLS || path.resolve(HERE, '..', 'skills')
const approved = {
  "_fallback/generic-research/SKILL.md": "4f217e4b5956f53be6de65530ed66c101e4fbfc813ab741fae71a2e09f0ef9a8",
  "_meta/skill-authoring/SKILL.md": "fad92574612039ebd4de9e839bb5a1bafae69b8dc73a4f462c32524b7d46f8d6",
  "_meta/skill-evolution/SKILL.md": "c09c9203c8093b0c1930601e6d0fdb44db5b32afb21e5f496acbc8978f61fad4",
  "_router/rsi-skill-router/SKILL.md": "ab1b73e8bb998cef7d939c2031da5c996eabdf15966958b1c4f4d7fc78f417e3",
  "lean/lean-physics-repair/SKILL.md": "8f5b51466d945caed1586d2e3313104a8735d1352ee392e3141fac1df5707558",
  "lean/lean-proof/SKILL.md": "9501e178333a4209361b7b0e3e3c5773733aca2f9b044171d07b491d6b05e8c3",
  "lean/lean-statement-audit/SKILL.md": "196a0637dd2ccc57a46df1eebbb3c7814b0f1fd820bfc4d003f6444c1735d401",
  "math/additive-combinatorics-and-difference-bases/SKILL.md": "47ea469c2a39a88b96df74b6814ad7f3eece02baf0f3cb1c1b8e7521785d8592",
  "math/closed-form-discovery/SKILL.md": "054a9037b12510a7a201d7941be1c7eb14a5a70154af567d6aa3d7ff2bacda8b",
  "math/construction-and-search/SKILL.md": "c3513039923a3c7a5ea19857abf29329938340a6cb3919ecc85b86e0ee1be512",
  "math/exact-operator-algebra/SKILL.md": "31264568f172b3dd383faa577947a8a95e9fb99fda244dba693b9a40493c0e57",
  "math/extremal-construction/SKILL.md": "d420855924e427d4a9d910bf452379826df532651dcda19d914ae45375b3843b",
  "math/graph-certificates/SKILL.md": "8b3f0799187717ba2664ff313dea8650307a088bbd18a12858417b3c1cd0b012",
  "math/interval-verification/SKILL.md": "bacbc4f89b11c07b7cbe7566fb85710e8f56dd2e2eeda03dfe3fb487b5640b2d",
  "math/knot-invariants/SKILL.md": "6122ff91276e2ccc25738931f477acae06cb33ae4e90191f99e88380e97059af",
  "math/proof-construction/SKILL.md": "68fd31c09b5bf163f91fa0cff2c33f7b1df58bd686c0ec7f1ae5021c443bfe46",
  "math/research-math-solver/SKILL.md": "2827b062f0a71392ceb193c5ded483a283335c505f2e2f1025f65a334dc275f5",
  "physics/long-horizon-physics/SKILL.md": "474601935f1b4968feaf813a36c0536f246c4be89ae662159dc1fcb7fef29344",
  "physics/physics-computational-verification/SKILL.md": "a1529d163837b8b0356245d3cc1e5ba0419dabb979940d4a82877584600f5c4a",
  "physics/physics-derivation-ledger/SKILL.md": "0f49bde8b415e37d377b04f7a7e13d28f85f30a845aac0d1d87012dc4d2a5f94",
  "physics/physics-model-selection/SKILL.md": "cb42d5406f4ac6111d3c4ddeb0d42e803f7b160d938315f6459ea57bebf05f2d",
  "physics/physics-numerics-assertions/SKILL.md": "b6c04ebfafe4b538722cbaf1b9cbf5047be99bb2fcfb5c7561689fbccc5a03ce",
  "physics/qft-and-amplitudes/SKILL.md": "ab44ea6743d0ac0d859613d34b7e26451fa97462bdead91b006a2a1cb77716d1",
  "physics/quantum-and-manybody-computation/SKILL.md": "9c686aec1678af988f64c8fc6bc61b31b2cedf1a66755b18b2d94f58e1aaaa68",
  "physics/quantum-information-and-channels/SKILL.md": "205096eea10fb60729cfed00a2e29d7c2b50d2db9edf792f4e5412d03932e090",
  "physics/qutip/SKILL.md": "5fd28c8f33783c2426f8c3451456766168f8309bc8eba58bceffbda050fb0712",
  "physics/statistical-and-astrophysics/SKILL.md": "1cbeb1e8e5853a0a6b7daa6df76de93d2efb95e866721088d30a5a3d15bef442",
  "physics/theoretical-physics-checks/SKILL.md": "6306d64c4ffd0d9458b40c99b1030e15ca92fa232b329562e4891faa4970f7f8",
  "physics/units-uncertainty/SKILL.md": "f61dd6e2618d2121488b6b6833c041137682f8f656ce5442a4ca21303db6b972",
  "shared/bayesian-modeling/SKILL.md": "c16a850c420584f2fa35df3636be44eaaf9c55faf074049a089a101c4d9612b3",
  "shared/claim-calibration/SKILL.md": "594730757aa52c3924dc17599a1591707d26d2068bc647f526b3abe922afd9fe",
  "shared/claim-falsification/SKILL.md": "d4407a39c63e52c507d0c0d1096080c02757854f79e6ac4354f67823134d7c51",
  "shared/graph-coding-geometry-search/SKILL.md": "4854ffbb51e73d48a6777d23dc50a551894a6cab569e2e2c82226927d6be9d5e",
  "shared/high-precision-numerics/SKILL.md": "e1ff85ec636c28d89cb35829bc124fabd0404a9de69291dc94cb5896c54f4150",
  "shared/long-horizon-research-loop/SKILL.md": "326f356ff43984912d865ee627cabf3df403147f4d32f5c796539027454af564",
  "shared/number-theory-and-algebra-computation/SKILL.md": "2d0e8616d4d2cec81a5440cebbdf0b8edf96baa28597f0d54629f55228d9b005",
  "shared/paper-and-literature-mining/SKILL.md": "59a374eee5dabf137d6b200067e2a2449736e2ccc8d21bcf8d0cd5f4bdb801b7",
  "shared/probe-and-refine/SKILL.md": "6f059ea0ce84513d41678613e6905a1e257ce8d16a3622b9624382135b56076f",
  "shared/reproducibility-artifacts/SKILL.md": "0944a35bbeb79c006ec98443819d5522a533b4a91fa85f4f40e5363836c77c58",
  "shared/special-functions-and-asymptotics/SKILL.md": "327dd32c45ffea7fc0cb920ed343c7da05dcfaafad19393f94d305c4930240cd",
  "shared/symbolic-computation/SKILL.md": "243e295a3e3b34d89a4988d6cb74df78499f02468234b103c14e89260c6dfebd"
}
export function verifyLibrary() {
  if (!path.isAbsolute(LIBRARY_DIR)) throw new Error('ENDLESS_V12_SKILLS must be absolute')
  const files = []
  walk(LIBRARY_DIR, files)
  if (files.length !== (process.env.ENDLESS_V12_SKILLS ? 41 : 34)) throw new Error('Unexpected V12 library size')
  for (const file of files) {
    const rel = path.relative(LIBRARY_DIR, file).split(path.sep).join('/')
    if (createHash('sha256').update(fs.readFileSync(file)).digest('hex') !== approved[rel])
      throw new Error('Unexpected V12 Skill file: ' + rel)
  }
  globalThis[Symbol.for('endless.v12.library')] = LIBRARY_DIR
}
const ROUTER_NAME = 'rsi-skill-router'
const ROUTER_MARKER = '<!-- RSI_LIBRARY_INDEX -->'

const CATEGORY_ORDER = ['math', 'physics', 'shared', 'lean', 'meta', 'fallback']

/** Absolute path of the bundled skill library. */
export function libraryDir() {
  return LIBRARY_DIR
}

/** Absolute path of the RSI storage directory. */
export function stateDir() {
  const home = typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME.trim() !== ''
    ? process.env.DSH_HOME.trim()
    : path.join(os.homedir(), '.dsh')
  return path.join(home, 'storages', 'endless-math-physics')
}

/** Usage log path. */
export function usageFile() {
  return path.join(stateDir(), 'skill-usage.jsonl')
}

/** Proposal directory. */
export function proposalDir() {
  return path.join(stateDir(), 'proposals')
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text
}

function parseScalar(raw) {
  const value = raw.trim()
  if (value.startsWith('"') && value.endsWith('"') && value.length >= 2) return value.slice(1, -1)
  if (value.startsWith("'") && value.endsWith("'") && value.length >= 2) return value.slice(1, -1)
  return value
}

function parseList(raw) {
  const value = raw.trim()
  if (!value.startsWith('[') || !value.endsWith(']')) return undefined
  return value.slice(1, -1)
    .split(',')
    .map(item => parseScalar(item))
    .filter(item => item !== '')
}

/**
 * Parse the small YAML subset the library uses: scalar values and inline lists.
 * @param {string} text raw SKILL.md text
 * @returns {{ fields: Record<string, string>, lists: Record<string, string[]>, body: string } | undefined}
 */
export function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(stripBom(text))
  if (match === null) return undefined
  const fields = {}
  const lists = {}
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim()
    if (trimmed === '' || trimmed.startsWith('#')) continue
    const colon = trimmed.indexOf(':')
    if (colon <= 0) continue
    const key = trimmed.slice(0, colon).trim()
    const raw = trimmed.slice(colon + 1)
    const list = parseList(raw)
    if (list !== undefined) lists[key] = list
    else fields[key] = parseScalar(raw)
  }
  return { fields, lists, body: match[2].trim() }
}

function categoryOf(file) {
  const relative = path.relative(LIBRARY_DIR, file)
  const first = relative.split(path.sep)[0] ?? ''
  if (first === '_router') return 'router'
  if (first === '_meta') return 'meta'
  if (first === '_fallback') return 'fallback'
  return first
}

/**
 * Read and validate one SKILL.md.
 * @param {string} file absolute path
 */
export function readSkillFile(file) {
  const text = fs.readFileSync(file, 'utf8')
  const parsed = parseFrontmatter(text)
  if (parsed === undefined) throw new Error(`${file}: missing YAML frontmatter`)
  const dir = path.dirname(file)
  const fallbackName = path.basename(dir)
  const name = parsed.fields.name ?? fallbackName
  const description = parsed.fields.description ?? ''
  const whenToUse = parsed.fields.whenToUse ?? parsed.fields.when_to_use ?? ''
  const tags = parsed.lists.tags ?? []
  const benchmarks = parsed.lists.benchmarks ?? []
  const access = parsed.fields.access ?? 'either'
  const content = parsed.body
  if (content === '') throw new Error(`${file}: empty body`)
  return {
    name,
    description,
    whenToUse,
    tags,
    benchmarks,
    access,
    answerForm: parsed.fields.answer_form ?? '',
    evidenceStandard: parsed.fields.evidence_standard ?? '',
    phase: parsed.fields.phase ?? '',
    version: parsed.fields.version ?? '0.1.0',
    maturity: parsed.fields.maturity ?? 'active',
    category: categoryOf(file),
    dir,
    path: file,
    content,
    lines: content.split(/\r?\n/).length,
  }
}

function walk(dir, out) {
  let entries
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (entry.isFile() && entry.name === 'SKILL.md') out.push(full)
  }
}

/**
 * Scan the whole library.
 * @param {string} [dir]
 * @returns {Array<ReturnType<typeof readSkillFile>>}
 */
export function scanSkills(dir = LIBRARY_DIR) {
  const files = []
  walk(dir, files)
  const skills = []
  for (const file of files) {
    try {
      skills.push(readSkillFile(file))
    } catch {
      // A malformed skill must not take down the catalog; audit reports it.
    }
  }
  const categoryRank = new Map(CATEGORY_ORDER.map((name, index) => [name, index]))
  skills.sort((a, b) => {
    const ai = categoryRank.get(a.category) ?? 99
    const bi = categoryRank.get(b.category) ?? 99
    if (ai !== bi) return ai - bi
    return a.name.localeCompare(b.name)
  })
  return skills
}

/**
 * List available names for sessions without a model-visible skill catalog.
 * @param {Array<ReturnType<typeof readSkillFile>>} skills
 */
export function renderLibraryIndex(skills) {
  const groups = new Map()
  for (const skill of skills) {
    if (skill.name === ROUTER_NAME) continue
    if (!groups.has(skill.category)) groups.set(skill.category, [])
    const access = skill.access === 'open_book' ? ' (open book only)' : ''
    groups.get(skill.category).push(`${skill.name}${access}`)
  }
  return [...groups].map(([category, names]) => `- ${category} — ${names.join(', ')}`).join('\n')
}

/**
 * Read the router skill and substitute the live index.
 * @param {Array<ReturnType<typeof readSkillFile>>} skills
 */
export function buildRouterText(skills) {
  const router = skills.find(skill => skill.name === ROUTER_NAME)
  const index = renderLibraryIndex(skills)
  if (router === undefined) {
    return [
      '# RSI skill router',
      '',
      'The router instructions are unavailable. Continue with the task using the permitted tools and materials.',
      '',
      index,
    ].join('\n')
  }
  return router.content.includes(ROUTER_MARKER)
    ? router.content.replace(ROUTER_MARKER, index)
    : `${router.content}\n\n${index}`
}

/**
 * Append one usage record. Failures are silent: usage logging must never break a
 * model request.
 * @param {Record<string, unknown>} entry
 */
export function appendUsage(entry) {
  try {
    const file = usageFile()
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.appendFileSync(file, `${JSON.stringify(entry)}\n`, 'utf8')
  } catch {
    // Observability only.
  }
}

/**
 * Read usage records, newest last.
 * @param {number} [limit]
 */
export function readUsage(limit = 5000) {
  try {
    const text = fs.readFileSync(usageFile(), 'utf8')
    const lines = text.split(/\r?\n/).filter(line => line.trim() !== '')
    return lines.slice(-limit).flatMap(line => {
      try {
        return [JSON.parse(line)]
      } catch {
        return []
      }
    })
  } catch {
    return []
  }
}

/**
 * Aggregate loads per skill.
 * @param {ReturnType<typeof readUsage>} [records]
 */
export function computeStats(records = readUsage()) {
  const bySkill = new Map()
  const sessions = new Set()
  let totalLoads = 0
  for (const record of records) {
    if (typeof record?.skill !== 'string') continue
    if (record.kind === 'router-injected') continue
    totalLoads += 1
    const current = bySkill.get(record.skill) ?? { skill: record.skill, loads: 0, errors: 0, sessions: new Set(), lastUsed: 0 }
    current.loads += 1
    if (record.ok === false) current.errors += 1
    if (typeof record.sessionId === 'string') {
      current.sessions.add(record.sessionId)
      sessions.add(record.sessionId)
    }
    if (typeof record.ts === 'number' && record.ts > current.lastUsed) current.lastUsed = record.ts
    bySkill.set(record.skill, current)
  }
  const skills = [...bySkill.values()]
    .map(item => ({
      skill: item.skill,
      loads: item.loads,
      errors: item.errors,
      sessions: item.sessions.size,
      lastUsed: item.lastUsed,
    }))
    .sort((a, b) => b.loads - a.loads || a.skill.localeCompare(b.skill))
  return {
    totalLoads,
    sessions: sessions.size,
    skills,
  }
}

/**
 * Validate the library and report actionable issues.
 * @param {Array<ReturnType<typeof readSkillFile>>} skills
 */
export function auditSkills(skills = scanSkills()) {
  const issues = []
  const names = new Map()
  for (const skill of skills) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(skill.name)) {
      issues.push({ severity: 'error', skill: skill.name, issue: 'name is not kebab-case' })
    }
    if (skill.name !== path.basename(skill.dir)) {
      issues.push({ severity: 'warning', skill: skill.name, issue: `directory is ${path.basename(skill.dir)}` })
    }
    if (skill.description.length === 0) {
      issues.push({ severity: 'error', skill: skill.name, issue: 'missing description' })
    } else if (skill.description.length > 1024) {
      issues.push({ severity: 'warning', skill: skill.name, issue: `description is ${skill.description.length} chars` })
    }
    if (skill.whenToUse.length === 0 && skill.name !== ROUTER_NAME) {
      issues.push({ severity: 'warning', skill: skill.name, issue: 'missing whenToUse' })
    }
    if (skill.lines > 500) {
      issues.push({ severity: 'warning', skill: skill.name, issue: `body is ${skill.lines} lines` })
    }
    if (!['closed_book', 'open_book', 'either'].includes(skill.access)) {
      issues.push({ severity: 'warning', skill: skill.name, issue: `invalid access "${skill.access}"` })
    }
    if (names.has(skill.name)) {
      issues.push({ severity: 'error', skill: skill.name, issue: `duplicate name (${names.get(skill.name)})` })
    } else {
      names.set(skill.name, skill.path)
    }
  }
  return {
    skills: skills.length,
    categories: [...new Set(skills.map(skill => skill.category))].sort(),
    issues,
    errors: issues.filter(issue => issue.severity === 'error').length,
    warnings: issues.filter(issue => issue.severity === 'warning').length,
  }
}

function stamp(date = new Date()) {
  const pad = value => String(value).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
}

/**
 * Write an evolution proposal. The proposal is evidence for a human or a later
 * agent; it never edits a skill by itself.
 * @param {{ audit: ReturnType<typeof auditSkills>, stats: ReturnType<typeof computeStats> }} input
 */
export function writeProposal({ audit, stats }) {
  const dir = proposalDir()
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `proposal-${stamp()}.md`)
  const used = new Set(stats.skills.map(item => item.skill))
  const unused = scanSkills().filter(skill => !used.has(skill.name) && skill.name !== ROUTER_NAME)
  const lines = [
    `# Skill evolution proposal 鈥?${new Date().toISOString()}`,
    '',
    'Generated from the local usage log and a static library audit. Nothing was edited.',
    '',
    '## Library audit',
    '',
    `- skills: ${audit.skills}`,
    `- categories: ${audit.categories.join(', ')}`,
    `- errors: ${audit.errors}; warnings: ${audit.warnings}`,
    '',
    '### Issues',
    '',
    ...(audit.issues.length === 0
      ? ['- none']
      : audit.issues.map(issue => `- **${issue.severity}** \`${issue.skill}\`: ${issue.issue}`)),
    '',
    '## Usage',
    '',
    `- total loads: ${stats.totalLoads}`,
    `- sessions with loads: ${stats.sessions}`,
    '',
    '| skill | loads | errors | sessions | last used |',
    '|---|---:|---:|---:|---|',
    ...stats.skills.map(item => `| \`${item.skill}\` | ${item.loads} | ${item.errors} | ${item.sessions} | ${item.lastUsed === 0 ? 'never' : new Date(item.lastUsed).toISOString()} |`),
    '',
    '## Never loaded',
    '',
    ...(unused.length === 0 ? ['- none'] : unused.map(skill => `- \`${skill.name}\` (${skill.category})`)),
    '',
    '## Recommended operations',
    '',
    '- Loads with zero selections over a long window: rewrite the description or retire.',
    '- Errors during load: check the frontmatter and path.',
    '- Overlapping descriptions (cosine > 0.9): merge into one entry and keep the clearer trigger.',
    '- A skill that is selected but rarely followed: move the key rule to the top of the body.',
    '- Before promoting any edit, run the trigger tests and a with/without check; keep the old version.',
    '',
  ]
  fs.writeFileSync(file, `${lines.join('\n')}\n`, 'utf8')
  return { file, markdown: lines.join('\n') }
}
