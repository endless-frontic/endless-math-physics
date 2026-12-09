/**
 * Single source of truth for the feature switch.
 *
 * Only one boolean is persisted: $DSH_HOME/storages/endless-math-physics/switches.json
 * "Mounted" is a runtime fact registered by the plugin's apply(), never persisted.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

/** Switch definitions. Adding one means a new row here, a plugin file, and a patch row. */
export const SWITCHES = [
  {
    id: 'skill',
    label: 'Self-organizing skill',
    summary: 'Serve the bundled skill library through a skill provider, inject the router at the start of a root session, and record every load.',
    plugin: 'endless-math-physics/plugins/skill.js',
    defaultEnabled: false,
  },
]

const IDS = new Set(SWITCHES.map(item => item.id))

/** Plugin ids whose apply() has run. */
const mounted = new Set()

/** Runtime switch-change subscribers. */
const listeners = new Set()

/**
 * Subscribe to switch changes; returns the unsubscribe function. Plugins use it
 * in apply() so a switch change takes effect immediately.
 * @param {(id: string, enabled: boolean) => void} listener
 */
export function onChange(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function emit(id, enabled) {
  for (const listener of listeners) {
    try {
      listener(id, enabled)
    } catch {
      // A subscriber's own error must not affect persistence.
    }
  }
}

function homeDir() {
  const env = process.env.DSH_HOME
  if (typeof env === 'string' && env.trim() !== '') return env.trim()
  return path.join(os.homedir(), '.dsh')
}

/** Persisted switch-state path. */
export function stateFile() {
  return path.join(homeDir(), 'storages', 'endless-math-physics', 'switches.json')
}

function defaults() {
  const result = {}
  for (const item of SWITCHES) result[item.id] = item.defaultEnabled
  return result
}

function normalize(value) {
  const merged = defaults()
  if (value && typeof value === 'object' && value.switches && typeof value.switches === 'object') {
    for (const id of IDS) {
      if (typeof value.switches[id] === 'boolean') merged[id] = value.switches[id]
    }
  }
  return merged
}

/** Read the persisted state; a missing or corrupt file falls back to defaults (all off), never throws. */
export function readSwitches() {
  try {
    const text = fs.readFileSync(stateFile(), 'utf8')
    return normalize(JSON.parse(text))
  } catch {
    return defaults()
  }
}

/** Read one switch. */
export function readSwitch(id) {
  if (!IDS.has(id)) throw new Error(`unknown switch: ${id}`)
  return readSwitches()[id]
}

/** Write one switch and return the complete state after the write. */
export function writeSwitch(id, enabled) {
  if (!IDS.has(id)) throw new Error(`unknown switch: ${id}`)
  if (typeof enabled !== 'boolean') throw new Error('enabled must be a boolean')
  const next = { ...readSwitches(), [id]: enabled }
  const file = stateFile()
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(temp, `${JSON.stringify({ version: 1, switches: next }, null, 2)}\n`, 'utf8')
  fs.renameSync(temp, file)
  emit(id, enabled)
  return next
}

/** Called by each plugin's apply() to register "this plugin is running". */
export function markMounted(id) {
  mounted.add(id)
}

/** Complete snapshot for the Web panel. */
export function snapshot() {
  const current = readSwitches()
  return {
    switches: SWITCHES.map(item => ({
      id: item.id,
      label: item.label,
      summary: item.summary,
      plugin: item.plugin,
      enabled: current[item.id] === true,
      mounted: mounted.has(item.id),
    })),
    stateFile: stateFile(),
  }
}
