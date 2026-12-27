/**
 * Host half of the workspace-tree-root bundle.
 *
 * The browser half replaces the workspace browsing region and derives the
 * tree from registered Workspace directory paths. The Host half enforces the
 * agreed isolation option A for sub-workspace Sessions: a Session whose
 * Workspace lies strictly inside another registered Workspace must not
 * receive the agent-instructions (AGENTS.md / CLAUDE.md) message chain.
 *
 * The interception point is `agent/pre-step`, registered on the AGENT scope
 * (inside `agent/created`). Agent-scope listeners wrap the root-scope chain,
 * so the instructions plugin's own pre-step listener — which appends its
 * message AFTER `await next()` — runs inside our `next()` and the message is
 * present when we filter. llm/stream is not used: loop-built requests are
 * deep-frozen there and must never be rewritten.
 */
const INSTRUCTION_SOURCE_KIND = 'agent-instructions'

/** Normalize separators for comparison (same rule the browser half uses). */
function folderPath(path) {
  const windows = /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\') || path.startsWith('//')
  return (windows ? path.replaceAll('\\', '/').toLowerCase() : path).replace(/\/+$/, '')
}

export function apply(ctx, config) {
  if (config?.suppressParentInstructions === false) return

  // Optional dependency: without the registry (or before it loads) no
  // Session is classified as a sub-workspace and nothing is filtered.
  let registry = undefined
  ctx.inject(['workspaceRegistry'], (scope) => {
    registry = scope.workspaceRegistry
    scope.effect(() => () => { registry = undefined }, 'workspace-tree-root: registry')
  })

  const isSubWorkspaceSession = (sessionId) => {
    if (registry === undefined) return false
    const workspaces = registry.list()
    const owning = workspaces.find(workspace => workspace.sessionIds.includes(sessionId))
    if (owning === undefined) return false
    const own = folderPath(owning.path)
    return workspaces.some((workspace) => {
      if (workspace.id === owning.id) return false
      const root = folderPath(workspace.path)
      return root !== own && own.startsWith(`${root}/`)
    })
  }

  const filters = new Map()
  ctx.on('agent/created', ({ agent }) => {
    if (filters.has(agent.id)) return
    const dispose = agent.ctx.on('agent/pre-step', async (payload, next) => {
      const decision = await next()
      if (decision.kind === 'reject' || !Array.isArray(decision.messages)) return decision
      if (!isSubWorkspaceSession(agent.id)) return decision
      const messages = decision.messages.filter(
        message => !(message?.source?.kind === INSTRUCTION_SOURCE_KIND),
      )
      if (messages.length === decision.messages.length) return decision
      return { ...decision, messages }
    })
    filters.set(agent.id, dispose)
  })
  ctx.on('agent/disposed', ({ agent }) => {
    const dispose = filters.get(agent.id)
    if (dispose !== undefined) {
      filters.delete(agent.id)
      dispose()
    }
  })
  ctx.effect(() => () => {
    for (const dispose of filters.values()) dispose()
    filters.clear()
  }, 'workspace-tree-root: per-agent filters')
}
