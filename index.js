/**
 * Endless Math Physics host entry (infrastructure, not the feature switch):
 * route registration for the Web panel and access to the persisted switch
 * state. The single feature plugin lives in plugins/skill.js.
 */

import { registerRoutes } from './lib/routes.js'
import { SWITCHES } from './lib/switches.js'

export const name = 'endless-math-physics'
export const inject = ['webServer']

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  ctx.effect(() => registerRoutes(ctx), 'endless-math-physics: routes')
  ctx.logger?.info?.(`[endless-math-physics] host ready: ${SWITCHES.map(item => item.id).join(', ')}`)
}
