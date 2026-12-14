import { fileURLToPath } from 'node:url'
import os from 'node:os'
import { registerSubmissionPathCheck } from './submission-paths.mjs'
import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
export const name = 'rsi-skill'
const skill = 'prl-bench-researcher'
const sha = '81ba25940cf3bb541a035b21b9c0c9ac90735a5c4ca499bdcd0cb5e63ba57e31'
const file = fileURLToPath(new URL('../prl.md', import.meta.url))
export function apply(ctx) {
  registerSubmissionPathCheck(ctx)
  const bytes = fs.readFileSync(file)
  if (createHash('sha256').update(bytes).digest('hex') !== sha) throw Error('PRL skill SHA mismatch')
  const text = '<shared_skill name="'+skill+'" sha256="'+sha+'">\n'+bytes.toString('utf8')+'\n</shared_skill>'
  ctx.on('agent/pre-step', async (payload, next) => {
    const decision = await next()
    const session = payload.agent?.session
    if (!session || session.header.parentSession || (session.header.delegationDepth ?? 0) > 0 || decision.kind === 'reject' || payload.signal?.aborted) return decision
    const events = session.snapshotEvents?.() ?? session.events ?? []
    const nodes = session.surface?.nodes
    const visible = Array.isArray(nodes) ? new Set(nodes) : undefined
    if (events.some(e => (!visible || visible.has(e.seq)) && e.type === 'user/message' && e.data?.source?.kind === 'dsh-rsi-skill' && e.data?.source?.name === skill && e.data?.content?.some(b => b.text === text))) return decision
    const dir = path.join(process.env.DSH_HOME || path.join(os.homedir(),'.dsh'),'storages','endless-math-physics')
    fs.mkdirSync(dir,{recursive:true})
    fs.appendFileSync(path.join(dir,'skill-usage.jsonl'),JSON.stringify({ts:Date.now(),sessionId:session.header.id,kind:'router-injected',skill,sha256:sha,ok:true})+'\n')
    return {...decision,messages:[...decision.messages,{id:randomUUID(),role:'user',content:[{type:'text',text}],source:{kind:'dsh-rsi-skill',form:'instructions',name:skill}}]}
  }, {prepend:true})
}

