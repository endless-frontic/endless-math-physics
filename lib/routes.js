/**
 * Local HTTP API for the Web panel of the Endless Math Physics bundle.
 * Same-origin only; every route is mounted under PREFIX.
 */

import { readSwitch, readSwitches, snapshot, writeSwitch } from './switches.js'
import {
  auditSkills,
  computeStats,
  libraryDir,
  proposalDir,
  readUsage,
  scanSkills,
  stateDir,
  usageFile,
  writeProposal,
} from './skill-library.js'
import { profileRows, profilesFile, readProfiles, recordOutcome } from './skill-profile.js'

const PREFIX = '/endless-math-physics/api'
const MAX_BODY_BYTES = 64 * 1024

function sendJson(response, status, value) {
  const body = JSON.stringify(value)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'content-length': Buffer.byteLength(body),
  })
  response.end(body)
}

function sameOrigin(request) {
  const origin = request.headers.origin
  if (typeof origin !== 'string' || origin === '') return true
  try {
    return new URL(origin).host === request.headers.host
  } catch {
    return false
  }
}

async function readJson(request) {
  let size = 0
  const chunks = []
  for await (const chunk of request) {
    size += chunk.length
    if (size > MAX_BODY_BYTES) throw new Error('request body too large')
    chunks.push(Buffer.from(chunk))
  }
  const text = Buffer.concat(chunks).toString('utf8').trim()
  return text === '' ? {} : JSON.parse(text)
}

/**
 * Register the panel routes.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @returns {() => void} route disposer
 */
export function registerRoutes(ctx) {
  return ctx.webServer.register({
    kind: 'prefix',
    path: PREFIX,
    auth: 'required',
    handler: async (request, response) => {
      if (!sameOrigin(request)) {
        sendJson(response, 403, { error: 'cross-origin request rejected' })
        return
      }

      const url = new URL(request.url ?? '/', 'http://localhost')
      const action = url.pathname.slice(PREFIX.length).replace(/^\/+/, '')

      try {
        if (request.method === 'GET' && action === 'state') {
          sendJson(response, 200, { ok: true, ...snapshot() })
          return
        }

        if (request.method === 'POST' && action === 'switch') {
          const body = await readJson(request)
          const switches = writeSwitch(body.id, body.enabled)
          ctx.logger?.info?.(`[endless-math-physics] switch ${body.id} -> ${body.enabled}`)
          sendJson(response, 200, { ok: true, switches, ...snapshot() })
          return
        }

        if (request.method === 'GET' && action === 'raw') {
          sendJson(response, 200, { switches: readSwitches() })
          return
        }

        if (request.method === 'GET' && action === 'skill/status') {
          const skills = scanSkills()
          sendJson(response, 200, {
            ok: true,
            enabled: readSwitch('skill'),
            library: libraryDir(),
            stateDir: stateDir(),
            usageFile: usageFile(),
            profilesFile: profilesFile(),
            proposalDir: proposalDir(),
            count: skills.length,
            router: skills.some(skill => skill.name === 'endless-skill-router'),
          })
          return
        }

        if (request.method === 'GET' && action === 'skill/list') {
          sendJson(response, 200, {
            ok: true,
            skills: scanSkills().map(skill => ({
              name: skill.name,
              category: skill.category,
              description: skill.description,
              benchmarks: skill.benchmarks,
              tags: skill.tags,
              version: skill.version,
            })),
          })
          return
        }

        if (request.method === 'GET' && action === 'skill/usage') {
          sendJson(response, 200, { ok: true, stats: computeStats(readUsage()), recent: readUsage(50) })
          return
        }

        if (request.method === 'GET' && action === 'skill/profiles') {
          const data = readProfiles()
          sendJson(response, 200, { ok: true, file: profilesFile(), updatedAt: data.updatedAt, profiles: profileRows(data) })
          return
        }

        if (request.method === 'POST' && action === 'skill/outcome') {
          const body = await readJson(request)
          if (typeof body.ok !== 'boolean') throw new Error('ok must be a boolean')
          const skills = Array.isArray(body.skills) ? body.skills.filter(item => typeof item === 'string') : []
          if (skills.length === 0) throw new Error('skills must not be empty')
          const result = recordOutcome(skills, body.ok)
          sendJson(response, 200, { ok: true, touched: result.touched, profiles: profileRows(result.data) })
          return
        }

        if (request.method === 'POST' && action === 'skill/audit') {
          sendJson(response, 200, { ok: true, audit: auditSkills(scanSkills()) })
          return
        }

        if (request.method === 'POST' && action === 'skill/evolve') {
          const audit = auditSkills(scanSkills())
          const stats = computeStats(readUsage())
          const proposal = writeProposal({ audit, stats })
          sendJson(response, 200, { ok: true, file: proposal.file, markdown: proposal.markdown })
          return
        }

        sendJson(response, 404, { error: `unknown endpoint: ${action}` })
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        ctx.logger?.warn?.(`[endless-math-physics] ${message}`)
        sendJson(response, 400, { error: message })
      }
    },
  })
}
