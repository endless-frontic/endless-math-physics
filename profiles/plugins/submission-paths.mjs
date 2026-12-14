import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

// The public instruction supplies both the numbered directory pattern and the required filenames.
export function misplacedFiles(instruction, root = '/app/submission') {
  const templates = Array.from(instruction.matchAll(/`\/app\/submission\/([a-zA-Z][\w-]*)_N\/([\w.-]+)`/g),
    m => ({prefix: m[1], file: m[2]}))
  if (!templates.length || !fs.existsSync(root)) return []
  const mismatches = new Map()
  function regular(file) { return fs.lstatSync(file, {throwIfNoEntry: false})?.isFile() === true }
  for (const entry of fs.readdirSync(root, {withFileTypes: true})) {
    if (!entry.isDirectory()) continue
    for (const {prefix, file} of templates) {
      if (!entry.name.startsWith(prefix)) continue
      const index = entry.name.slice(prefix.length)
      if (!/^[1-9]\d*$/.test(index)) continue
      const actual = path.posix.join(entry.name, file)
      const required = path.posix.join(prefix + '_' + index, file)
      if (regular(path.join(root, actual)) && !regular(path.join(root, required))) {
        mismatches.set(required, { actual, required })
      }
    }
  }
  return [...mismatches.values()].sort((a,b) => a.required.localeCompare(b.required))
}

export function registerSubmissionPathCheck(ctx, root = '/app/submission') {
  const notified = new WeakMap()
  ctx.on('agent/turn-stopping', ({agent, turn, signal}) => {
    const session = agent?.session
    if (!session || signal?.aborted || session.header.parentSession || (session.header.delegationDepth ?? 0) > 0) return
    const events = session.snapshotEvents?.() ?? session.events ?? []
    const start = events.findLastIndex(e => e.type === 'turn/start' && (turn == null || e.data.turn === turn))
    if (start < 0) return
    const startSeq = events[start].seq
    if (notified.get(session) === startSeq) return
    const current = events.slice(start + 1)
    if (current.some(e => e.type === 'user/message' && e.data?.source?.kind === 'dsh-rsi-skill' &&
        e.data.source.name === 'submission-path-check')) return
    const user = current.findLast(e => e.type === 'user/message' && e.data?.source?.kind === 'user')
    const instruction = (user?.data?.content ?? []).filter(b => b.type === 'text').map(b => b.text).join('\n')
    const mismatches = misplacedFiles(instruction, root)
    if (!mismatches.length) return
    const detail = mismatches.map(m => 'Found ' + m.actual + '. The task requests ' + m.required + '.').join('\n')
    const text = 'The task specifies submission paths that differ from the files you wrote. '
      + 'Check the listed paths against the task and put the completed deliverables in their required locations.\n' + detail
    agent.steer({id: randomUUID(), role:'user', content:[{type:'text',text}],
      source:{kind:'dsh-rsi-skill',form:'instructions',name:'submission-path-check'}})
    notified.set(session, startSeq)
  })
}
