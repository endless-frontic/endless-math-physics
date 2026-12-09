/**
 * Per-skill profile: trigger, success, and failure counts.
 *
 * A trigger is one `skill` tool load (recorded by the plugin). An outcome is
 * explicit: the user or the model calls `/endless-skill outcome success|failure`
 * after a task. Session-level attribution is deliberate; whether the model
 * actually followed the skill is not observable from the harness.
 *
 * PROFILE.md documents exactly these counters and the attempt-level metrics that
 * are planned but not implemented in this version.
 */

import fs from 'node:fs'
import path from 'node:path'
import { readUsage, scanSkills, stateDir } from './skill-library.js'

const VERSION = 1
const MAX_SESSIONS = 50

/** Absolute path of the profile store. */
export function profilesFile() {
  return path.join(stateDir(), 'skill-profiles.json')
}

function emptyProfile(skill) {
  return {
    name: skill.name,
    category: skill.category,
    benchmarks: skill.benchmarks,
    triggered: 0,
    succeeded: 0,
    failed: 0,
    lastTriggered: null,
    lastOutcome: null,
    sessions: [],
    notes: '',
  }
}

function normalize(raw, skills) {
  const source = raw && typeof raw === 'object'
    ? (raw.profiles && typeof raw.profiles === 'object'
      ? raw.profiles
      : (raw.skills && typeof raw.skills === 'object' ? raw.skills : {}))
    : {}
  const profiles = {}
  for (const skill of skills) {
    const current = source[skill.name]
    const base = emptyProfile(skill)
    profiles[skill.name] = {
      ...base,
      ...(current && typeof current === 'object' ? current : {}),
      name: skill.name,
      category: skill.category,
      benchmarks: skill.benchmarks,
      triggered: Number.isFinite(current?.triggered) ? current.triggered : 0,
      succeeded: Number.isFinite(current?.succeeded) ? current.succeeded : 0,
      failed: Number.isFinite(current?.failed) ? current.failed : 0,
      sessions: Array.isArray(current?.sessions) ? current.sessions.slice(-MAX_SESSIONS) : [],
    }
  }
  // Keep removed skills in the file for history, but do not invent counts.
  for (const [name, current] of Object.entries(source)) {
    if (!(name in profiles) && current && typeof current === 'object') profiles[name] = current
  }
  return profiles
}

function readRaw() {
  try {
    return JSON.parse(fs.readFileSync(profilesFile(), 'utf8'))
  } catch {
    return undefined
  }
}

function seedFromUsage(profiles) {
  for (const record of readUsage()) {
    if (record?.kind !== 'load' || typeof record.skill !== 'string') continue
    const profile = profiles[record.skill]
    if (profile === undefined) continue
    profile.triggered += 1
    if (typeof record.ts === 'number' && (profile.lastTriggered === null || record.ts > profile.lastTriggered)) {
      profile.lastTriggered = record.ts
    }
    if (typeof record.sessionId === 'string' && !profile.sessions.includes(record.sessionId)) {
      profile.sessions.push(record.sessionId)
      if (profile.sessions.length > MAX_SESSIONS) profile.sessions.shift()
    }
  }
}

/**
 * Read the profile store, creating missing entries and seeding trigger counts
 * from the usage log on first creation.
 * @param {Array<{ name: string, category: string, benchmarks: string[] }>} [skills]
 *   the visible skill set (bundled plus configured external skills)
 */
export function readProfiles(skills = scanSkills()) {
  const raw = readRaw()
  const first = raw === undefined
  const profiles = normalize(raw, skills)
  if (first) seedFromUsage(profiles)
  return {
    version: VERSION,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    profiles,
  }
}

/**
 * Persist the profile store atomically.
 * @param {{ version: number, updatedAt: string, profiles: Record<string, unknown> }} data
 */
export function writeProfiles(data) {
  const file = profilesFile()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.tmp`
  const body = JSON.stringify({ ...data, version: VERSION, updatedAt: new Date().toISOString() }, null, 2)
  fs.writeFileSync(temp, `${body}\n`, 'utf8')
  fs.renameSync(temp, file)
}

/**
 * Record one or more skill triggers.
 * @param {readonly string[]} names
 * @param {string | undefined} sessionId
 * @param {Array<{ name: string, category: string, benchmarks: string[] }>} [skills]
 */
export function recordTrigger(names, sessionId, skills = scanSkills()) {
  if (names.length === 0) return readProfiles(skills)
  const data = readProfiles(skills)
  const now = Date.now()
  for (const name of names) {
    const profile = data.profiles[name]
    if (profile === undefined) continue
    profile.triggered += 1
    profile.lastTriggered = now
    if (typeof sessionId === 'string' && !profile.sessions.includes(sessionId)) {
      profile.sessions.push(sessionId)
      if (profile.sessions.length > MAX_SESSIONS) profile.sessions.shift()
    }
  }
  writeProfiles(data)
  return data
}

/**
 * Record a success or failure for one or more skills.
 * @param {readonly string[]} names
 * @param {boolean} ok
 * @param {Array<{ name: string, category: string, benchmarks: string[] }>} [skills]
 */
export function recordOutcome(names, ok, skills = scanSkills()) {
  const data = readProfiles(skills)
  const now = Date.now()
  const touched = []
  for (const name of names) {
    const profile = data.profiles[name]
    if (profile === undefined) continue
    if (ok) profile.succeeded += 1
    else profile.failed += 1
    profile.lastOutcome = { ok, at: now }
    touched.push(name)
  }
  if (touched.length > 0) writeProfiles(data)
  return { data, touched }
}

/** Rows for a compact table, sorted by triggers then name. */
export function profileRows(data = readProfiles()) {
  return Object.values(data.profiles)
    .filter(profile => typeof profile?.name === 'string')
    .sort((a, b) => (b.triggered ?? 0) - (a.triggered ?? 0) || a.name.localeCompare(b.name))
}
