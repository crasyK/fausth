// Fausth on Claude Code (spec §15, a hosted run): Claude Code keeps its loop, its model call and its tools; the
// harness file named by FAUSTH_HARNESS decides at Claude Code's events, and the engine writes the run's Fausth log.
//
// Where each harness event meets Claude Code:
//   system prompt              prompt.compose (the engine's system entry replaces Claude Code's sections)
//   user_prompt, session_start prompt.submit (the rendered user message and its contexts; a deny drops the prompt)
//   pre_request, post_response turn.step (the engine's request gates the step; retry resends; the reply is buffered)
//   pre_check, pre_tool        tool.call (deny, or run with the engine's arguments)
//   post_tool                  tool.run (the mod runs the call; the model reads the engine's rendering of the result)
//   contexts after the calls   PostToolBatch (additionalContext); an `end` stops the session
//   stop                       Stop (a `continue` blocks the stop with its text)
// Without FAUSTH_HARNESS the mod does nothing. FAUSTH_FIXTURE names a folder where the run is also kept as a fixture.
import type { Register } from 'claude-code'
import { HostedRun, canonical, harnessErrors, readHarness, readHarnessFile } from './fausth.js'

type Json = null | boolean | number | string | Json[] | { [k: string]: Json }
type Binding = { host: true } | { command: string[]; cwd?: string }

interface Active {
  run: HostedRun
  harness: any
  bindings: Map<string, Binding>
  logPath: string
  /** FAUSTH_FIXTURE: a folder where the run is also kept as a conformance fixture (spec §14) that replays to its log. */
  fixtureDir?: string
  lines: string[]
  saved: number
  /** The ids of the model's calls: any other call (the mod's own re-issue, another plugin's) passes through. */
  calls: Set<string>
  /** The messages of the last request Claude Code sent for the engine. */
  sent: any[] | null
  /** The names of the tools the session began with. */
  tools: string | null
  error?: string
}

let active: Active | null = null
let failure: string | null = null

const dirname = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) || '/' : '.')
const absolute = (base: string, p: string) => (p.startsWith('/') ? p : `${base}/${p}`)

/** The run's log, written whole after each change (the log is small; the file is the run's record). */
async function save($: any): Promise<void> {
  const a = active
  if (!a || a.saved === a.lines.length) return
  a.saved = a.lines.length
  await $.fs.write(a.logPath, a.lines.join(''))
  if (a.fixtureDir) {
    for (const [name, text] of Object.entries(a.run.fixture())) {
      const file = name === 'harness' ? 'harness.json' : name === 'host_values' ? 'host_values.json' : `${name}.jsonl`
      if (text) await $.fs.write(`${a.fixtureDir}/${file}`, text)
    }
  }
}

/** The harness and the deployment: FAUSTH_HARNESS, FAUSTH_DEPLOYMENT (bindings), FAUSTH_LOG. */
async function load($: any, cwd: string): Promise<void> {
  const path = await $.env.get('FAUSTH_HARNESS')
  if (!path) return
  try {
    const read = (p: string) => $.fs.read(p) as Promise<string>
    const harness = await readHarnessFile(read, absolute(cwd, path))
    const errors = harnessErrors(harness)
    if (errors.length > 0) throw new Error(`invalid harness ${path}: ${errors.join('; ')}`)
    const bindings = new Map<string, Binding>()
    const deployment = await $.env.get('FAUSTH_DEPLOYMENT')
    if (deployment) {
      const file = absolute(cwd, deployment)
      const d = readHarness(await read(file)) as { bindings?: Record<string, Binding> }
      for (const [id, b] of Object.entries(d.bindings ?? {})) {
        bindings.set(id, 'command' in b ? { ...b, cwd: absolute(dirname(file), b.cwd ?? '.') } : b)
      }
    }
    // every handler needs a command; a tool without one is Claude Code's own (checked at tool.list)
    for (const id of Object.keys((harness as any).handlers ?? {})) {
      if (!('command' in (bindings.get(id) ?? {}))) throw new Error(`handler ${id} has no command binding`)
    }
    for (const [id, b] of bindings) {
      if (!('command' in b) && (b as any).host !== true) throw new Error(`binding ${id}: a binding is {host: true} or {command: [...]}`)
    }
    const sessionId = await $.session.id()
    const logPath = absolute(cwd, (await $.env.get('FAUSTH_LOG')) || `.fausth/runs/${sessionId}.log.jsonl`)
    const lines: string[] = []
    const values = await hostValues($, cwd)
    const run = new HostedRun(harness as any, {
      values: () => values,
      onEntry: (e: unknown) => { lines.push(`${canonical(e as Json)}\n`) },
      handler: (id: string, input: Json) => {
        const b = bindings.get(id)
        if (!b || !('command' in b)) return Promise.reject(new Error(`handler ${id} has no command binding`))
        return command($, b, input, true)
      },
    })
    const fixture = await $.env.get('FAUSTH_FIXTURE')
    active = { run, harness, bindings, logPath, lines, saved: 0, calls: new Set(), sent: null, tools: null, ...(fixture && { fixtureDir: absolute(cwd, fixture) }) }
  } catch (err) {
    failure = `fausth: ${err instanceof Error ? err.message : String(err)}`
  }
}

async function hostValues($: any, cwd: string): Promise<Record<string, string>> {
  const now = new Date()
  return {
    CWD: cwd,
    HOME: (await $.env.get('HOME')) ?? '',
    DATE: now.toISOString().slice(0, 10),
    YEAR: String(now.getUTCFullYear()),
    TIMEZONE: 'UTC',
    PROVIDER: 'anthropic',
    MODEL: (await $.env.get('ANTHROPIC_MODEL')) ?? '',
  }
}

/** A command binding: the input as canonical JSON on stdin, the result on stdout (a tool's as text, a handler's as
 * JSON: its decision); a failure exits non-zero, its stderr the error. */
async function command($: any, b: { command: string[]; cwd?: string }, input: Json, json = false): Promise<{ ok: true; result: Json } | { ok: false; error: string }> {
  let out = ''
  let err = ''
  const stream = $.process.spawn({ argv: b.command, cwd: b.cwd, input: canonical(input) })
  let r = await stream.next()
  while (!r.done) {
    const c = r.value as { stream?: string; text?: string; data?: string }
    const text = c.text ?? c.data ?? ''
    if (c.stream === 'stderr') err += text
    else out += text
    r = await stream.next()
  }
  const code = (r.value as { code: number | null }).code
  if (code !== 0) return { ok: false, error: (err || out).replace(/\n$/, '') || `exit ${code}` }
  if (!json) return { ok: true, result: out.replace(/\n$/, '') }
  try {
    return { ok: true, result: JSON.parse(out) as Json }
  } catch {
    return { ok: false, error: `the handler's output is not JSON: ${out.slice(0, 200)}` }
  }
}

/** A tool name every provider takes (OpenAI's rule, the strictest). A call the model named otherwise (a path, markup,
 * its own thoughts) is kept in Claude Code's conversation as INVALID_TOOL, so the provider doesn't refuse every later
 * request for it (a 400 no retry mends); the engine and the log keep the name the model wrote. */
const TOOL_NAME = /^[a-zA-Z0-9_-]{1,64}$/
const INVALID_TOOL = 'invalid-tool'
const wireName = (name: string): string => (TOOL_NAME.test(name) ? name : INVALID_TOOL)

/** Claude Code's streamed reply as the model response the engine takes (spec §14). A step without a stop is a request
 * that failed (Claude Code retried it first): the response is a failure. */
function response(chunks: any[], result: any): Json {
  if (!chunks.some((c) => c?.kind === 'stop') && !result?.stopReason) {
    return { failure: 'the model request failed (Claude Code gave no reply; its output names the error)' }
  }
  let text = ''
  let reasoning = ''
  const calls = new Map<number, { id: string; name: string; raw: string }>()
  let finish: string | undefined
  for (const c of chunks) {
    if (c.kind === 'text') text += c.text
    else if (c.kind === 'thinking') reasoning += c.text
    else if (c.kind === 'tool') calls.set(c.index, { id: c.id, name: c.name, raw: '' })
    else if (c.kind === 'input' && calls.has(c.index)) calls.get(c.index)!.raw += c.json
    else if (c.kind === 'stop') finish = c.stopReason
  }
  const toolCalls: Json[] = [...calls.entries()].sort((a, b) => a[0] - b[0]).map(([, c]): Json => {
    if (c.raw.trim() === '') return { tool: c.name, args: {}, raw: '', call_id: c.id }
    try {
      return { tool: c.name, args: JSON.parse(c.raw) as Json, raw: c.raw, call_id: c.id }
    } catch {
      return { tool: c.name, malformed: c.raw, call_id: c.id }
    }
  })
  const out: { [k: string]: Json } = { text, tool_calls: toolCalls }
  if (reasoning) out.reasoning = reasoning
  if (finish ?? result?.stopReason) out.finish = finish ?? result.stopReason
  if (result?.usage) out.usage = result.usage as Json
  return out
}

/** The engine's request for the first message of a turn: the user's message as rendered, and the contexts beside it. */
function turnMessage(request: any): { text: string; context: string[] } {
  const msgs = request.messages as { role: string; text: string }[]
  const after = msgs.slice(msgs.map((m) => m.role).lastIndexOf('assistant') + 1).filter((m) => m.role !== 'tool')
  const last = after.map((m) => m.role).lastIndexOf('user')
  return { text: last < 0 ? '' : after[last]!.text, context: after.filter((_, i) => i !== last).map((m) => m.text) }
}

/** Why Claude Code can't send the engine's request, or null. Claude Code keeps the conversation itself and only adds
 * to it (a reply, tool results, texts after them, a prompt), sends a step again unchanged, keeps the session's tool
 * list, and of the request parameters takes only the effort. */
function uncarried(sent: any[] | null, request: any, retry: boolean, tools: string | null): string | null {
  const { reply_check: _c, reasoning_effort: effort, ...params } = (request.params ?? {}) as Record<string, unknown>
  if (Object.keys(params).length > 0) return `the request parameters ${Object.keys(params).join(', ')} are not carried on Claude Code`
  if (effort !== undefined && !EFFORTS.includes(effort as string)) return `reasoning_effort ${String(effort)} is none of Claude Code's levels`
  if (tools !== null && canonical(request.tools.map((t: any) => t.name)) !== tools) {
    return 'the harness changed the tools offered; Claude Code keeps the tool list the session began with'
  }
  const messages = request.messages
  if (sent === null) return null
  if (retry) {
    return canonical(messages) === canonical(sent) ? null
      : 'a post_response retry changed the conversation (a text, a kept reply, replace_context); Claude Code resends a step as it was'
  }
  if (messages.length < sent.length || canonical(messages.slice(0, sent.length)) !== canonical(sent)) {
    return 'the harness changed earlier messages (replace_context, a transient or refreshed message, a modify); Claude Code keeps its own'
  }
  return null
}

/** Claude Code's effort levels, which a request's `reasoning_effort` sets for its step. */
const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']

export const register: Register = (on) => {
  on('session.start', async ($: any, e: any, next: any) => {
    const r = await next(e)
    await load($, e.cwd)
    const a = active
    if (a) {
      // each declared tool's run, by its exact name (tool.run is heard only so)
      for (const name of Object.keys(a.harness.tools ?? {})) {
        on('tool.run', { tool: name } as any, async ($$: any, ev: any, nx: any) => toolRun($$, ev, nx, name))
      }
    }
    return r
  })

  on('tool.list', async ($: any, e: any, next: any) => {
    const r = await next(e)
    const a = active
    if (!a) return r
    const declared = a.harness.tools ?? {}
    const pool = (r.value as any[]).filter((t) => t.name in declared && !('command' in (a.bindings.get(t.name) ?? {})))
    const missing = Object.keys(declared).filter((n) => !('command' in (a.bindings.get(n) ?? {})) && !pool.some((t) => t.name === n))
    if (missing.length > 0) {
      failure = `fausth: no command binding and no Claude Code tool for ${missing.join(', ')}`
      a.run.abort()
    }
    for (const [name, t] of Object.entries<any>(declared)) {
      const b = a.bindings.get(name)
      if (b && 'command' in b) {
        pool.push({ name, description: t.description ?? '', mcp: false, inputSchema: t.input ?? { type: 'object' }, isDeferred: false })
      }
    }
    return { ...r, value: pool }
  })

  on('prompt.compose', async ($: any, e: any, next: any) => {
    const a = active
    if (!a) return next(e)
    await a.run.next()
    const system = [...a.run.entries].reverse().find((x: any) => x.type === 'system' && x.depth === undefined)
    return { sections: [{ id: 'fausth:system', text: String(system?.text ?? ''), scope: 'session' }] }
  })

  on('prompt.context', async ($: any, e: any, next: any) => (active ? { blocks: [] } : next(e)))

  on('prompt.submit', async ($: any, e: any, next: any) => {
    if (failure) return { drop: failure }
    const a = active
    if (!a || e.command) return next(e)
    const action = await a.run.submit(e.text)
    await save($)
    if (action.kind === 'user') return { drop: a.run.denial() || 'fausth: the harness denied the message' }
    if (action.kind === 'ended') return { drop: `fausth: the run ended (${action.reason})` }
    const { text, context } = turnMessage(action.request)
    return next({ ...e, text, context })
  })

  on('turn.step', async function* ($: any, e: any, next: any) {
    const a = active
    if (!a || e.agentId) return yield* next(e)
    let retry = false
    for (;;) {
      const action = await a.run.next()
      if (action.kind !== 'request') {
        // the run is over: the step answers with why, in place of the model (the run's log has the rest)
        await save($)
        const reason = action.kind === 'ended' ? action.reason : 'no request'
        const answer = `fausth: the run ended (${reason}${a.error ? `: ${a.error}` : ''})`
        yield { kind: 'text', index: 0, text: answer }
        yield { kind: 'stop', stopReason: 'end_turn', usage: null }
        return { turnId: e.turnId, index: e.index, answer, toolUses: [], stopReason: 'end_turn', usage: null }
      }
      const why = uncarried(a.sent, action.request, retry, a.tools)
      if (why) {
        a.error = `hosted on Claude Code: ${why}`
        a.run.fail(a.error)
        continue
      }
      a.sent = action.request.messages
      a.tools ??= canonical(action.request.tools.map((t: any) => t.name))
      const effort = action.request.params?.reasoning_effort
      const gen = next(effort === undefined ? e : { ...e, effort })
      const chunks: any[] = []
      let r = await gen.next()
      while (!r.done) { chunks.push(r.value); r = await gen.next() }
      const reaction = await a.run.respond(response(chunks, r.value) as any)
      await save($)
      if (reaction.kind === 'retry') { retry = true; continue }
      for (const c of chunks) if (c?.kind === 'tool' && c.id) a.calls.add(c.id)
      for (const c of chunks) yield c?.kind === 'tool' && typeof c.name === 'string' ? { ...c, name: wireName(c.name) } : c
      const toolUses = r.value?.toolUses
      return Array.isArray(toolUses) ? { ...r.value, toolUses: toolUses.map((t: any) => ({ ...t, name: wireName(t.name) })) } : r.value
    }
  })

  on('tool.call', async ($: any, e: any, next: any) => {
    const a = active
    if (!a || e.agentId || !a.calls.has(e.tool_use_id)) return next(e)
    const v = await a.run.verdict(e.tool_use_id)
    await save($)
    if (!v.run) { a.calls.delete(e.tool_use_id); return { deny: v.text } }
    const { tool, tool_use_id, requestMeta } = e
    return next({ tool, tool_use_id, ...(requestMeta && { requestMeta }), ...(v.args as object) })
  }).catch(($: any, e: any, next: any) => (next.called ? next(e) : { deny: 'fausth: the harness host failed on this call' }))

  on('classic.PostToolBatch' as any, async ($: any, e: any, next: any) => {
    const r = await next(e)
    const a = active
    if (!a) return r
    const action = await a.run.next()
    await save($)
    if (action.kind === 'ended') return { ...r, preventContinuation: true, stopReason: `fausth: the run ended (${action.reason})` }
    if (action.kind !== 'request') return r
    const context = HostedRun.contexts(action.request)
    return context.length ? { ...r, additionalContext: [...(r.additionalContext ?? []), ...context] } : r
  })

  on('classic.Stop' as any, async ($: any, e: any, next: any) => {
    const a = active
    if (!a) return next(e)
    const action = await a.run.next()
    await save($)
    if (action.kind !== 'request') return next(e)
    const context = HostedRun.contexts(action.request)
    return { block: context.join('\n\n') || 'Continue.' }
  })

  on('session.end', async ($: any, e: any, next: any) => {
    const a = active
    if (a) {
      a.run.close()
      await Promise.race([a.run.done.catch(() => null), $.clock.sleep(5000)])
      await save($)
    }
    return next(e)
  })
}

/** A declared tool's call that the engine let through: Claude Code runs it (or its command binding does), the engine
 * checks and logs the result, and the model reads what the engine renders. */
async function toolRun($: any, e: any, next: any, name: string): Promise<any> {
  const a = active
  if (!a || e.agentId || !a.calls.has(e.tool_use_id)) return next(e)
  const id = e.tool_use_id
  const b = a.bindings.get(name)
  if (b && 'command' in b) {
    const { tool: _t, tool_use_id: _i, requestMeta: _m, agentId: _a, ...input } = e
    const answer = await command($, b, input as Json)
    a.run.ran(id, answer)
    const shown = await a.run.shown(id)
    a.calls.delete(id)
    await save($)
    return answer.ok ? { result: shown } : { deny: shown }
  }
  // Claude Code reads a hook's `content` in place of the record only where the hook ran the tool itself, so the mod
  // re-issues the call (already allowed: tool.run comes after the permission check) and answers with the engine's text.
  const { tool, tool_use_id: _i, requestMeta: _m, agentId: _a, ...input } = e
  const r = await $.tool.call({ tool, ...input })
  const text = String(r.text ?? (typeof r.result === 'string' ? r.result : canonical(r.result ?? null)))
  a.run.ran(id, r.deny !== undefined ? { ok: false, error: r.deny } : r.isError ? { ok: false, error: text } : { ok: true, result: text })
  const shown = await a.run.shown(id)
  a.calls.delete(id)
  await save($)
  if (r.deny !== undefined || r.isError) return { deny: shown }
  return { result: r.result, content: [{ type: 'text', text: shown }], ...(r.context && { context: r.context }) }
}
