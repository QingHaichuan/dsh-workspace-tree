/**
 * Workspace tree root — browser half.
 *
 * Replaces the workspace browsing region (`sidebar.workspaces`, priority -1
 * shadows the shipped priority-0 occupant) with a root-scoped tree:
 *  - any registered Workspace can become the browsing root; "All workspaces"
 *    exits the scope; the choice and expansion state persist per browser;
 *  - Workspace rows keep one-click New Session, plus a split arrow menu with
 *    "New session" and "Add sub-workspace…"; the "…"/right-click menu adds
 *    "Add sub-workspace…" and "Use this workspace as root" and keeps other
 *    plugins' Workspace menu contributions (built-in rename/delete are
 *    re-hosted here because the shipped dialogs lived in the replaced
 *    browser);
 *  - Session rows reuse the shared context menu and the shipped row-action
 *    slots, so pin/archive/rename/fork/unread and other plugins' entries keep
 *    working;
 *  - search defaults to the current root scope with an explicit
 *    "Search all workspaces" switch; opening an out-of-scope result exits the
 *    root view first;
 *  - adding a sub-workspace browses only below the parent directory, rejects
 *    the parent itself, resolves duplicates, and by default registers + opens
 *    a blank Session ("Add only" is one click away).
 *
 * Loader lane: React and the primitives are baseline externals resolved
 * through the Module Loader's require.
 */
window.__ModuleLoader__.load({
  id: '@local/workspace-tree-root',
  factory(require) {
    const React = require('react')
    const P = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const {
      useCallback, useEffect, useMemo, useRef, useState, useId,
    } = React
    const {
      Menu, Tooltip, Modal, StateDot,
      IconFolderOpenRegular, IconFolderCloseRegular, IconTriangleRightFillRegular,
      IconNewChatOutlineRegular, IconProjectAddOutlineRegular, IconSearchOutlineRegular,
      IconCloseFillRegular, IconSlidersTwoOutlineRegular, IconUnarchiveOutlineRegular, IconArchiveOutlineRegular,
      IconPinFillRegular, IconEditOutlineRegular, IconTrashOutlineRegular,
      IconPinOutlineRegular, IconWarningOutlineRegular, IconWorkspaceTreeOutlineRegular,
    } = P

    const NS = 'workspaceTreeRoot'
    const en = {
      'scope.all': 'All workspaces',
      'scope.title': 'Workspace scope',
      'scope.setRoot': 'Use this workspace as root',
      'scope.exit': 'Exit root view',
      'action.newSession': 'New session',
      'action.addSub': 'Add sub-workspace…',
      'action.menu.aria': 'Actions for {name}',
      'action.session.aria': 'Actions for {name}',
      'action.split.aria': 'More actions for {name}',
      'action.unarchive': 'Unarchive',
      'action.archive': 'Archive session',
      'action.pin': 'Pin session',
      'action.unpin': 'Unpin session',
      'menu.rename': 'Rename workspace',
      'menu.delete': 'Delete workspace',
      'menu.delete.description': 'Only the workspace registration is removed; the directory, its files, and every session log are kept.',
      'dialog.cancel': 'Cancel',
      'dialog.save': 'Save',
      'dialog.delete': 'Delete',
      'dialog.rename.placeholder': 'Workspace title',
      'picker.title': 'Add sub-workspace',
      'picker.description': 'Pick a directory below “{name}” to register as a new workspace.',
      'picker.selectCurrent': 'Use this folder',
      'picker.up': 'Up one level',
      'picker.empty': 'No subdirectories here',
      'picker.native': 'Choose with system picker…',
      'picker.registered': 'This folder is already a workspace',
      'picker.openExisting': 'Open it',
      'picker.notUnder': 'The picked folder is not inside “{name}”.',
      'picker.parentSelf': 'Pick a folder inside “{name}”, not the workspace itself.',
      'picker.confirm': 'Add',
      'picker.openAfter': 'Open a new session after adding',
      'notice.outOfScope': 'This session belongs to “{name}”, outside the selected root scope.',
      'notice.viewAll': 'View all workspaces',
      'notice.toWorkspace': 'Switch to “{name}”',
      'notice.rootLost': 'The root workspace no longer exists; showing all workspaces.',
      'notice.subAdded': 'Added “{name}” as a workspace.',
      'notice.loadFailed': 'Directory listing failed: {message}',
      'notice.archiveActive': 'The session still has running work; it was not archived.',
      'search.placeholder': 'Search sessions',
      'search.all': 'Search all workspaces',
      'search.inScope': 'Current scope only',
      'group.ungrouped': 'Ungrouped',
      'group.showMore': 'Show {n} more',
      'group.collapse': 'Collapse',
      'session.new': 'New session',
      'session.untitled': 'Untitled',
      'row.pinned': 'Pinned',
      'toast.archivedNotOpenable': 'Archived sessions cannot be opened; unarchive them first.',
      'status.waitingApproval': 'Waiting for approval',
      'status.planReview': 'Plan awaiting review',
      'status.waitingAnswer': 'Waiting for an answer',
      'status.failed': 'Failed',
      'status.unread': 'Unread completion',
      'status.running': 'Running',
      'status.idle': 'Idle',
      'status.compact.approval': 'Approval',
      'status.compact.planReview': 'Plan review',
      'status.compact.answer': 'Answer',
      'time.now': 'now',
      'time.min': '{n}min',
      'time.hour': '{n}h',
      'time.day': '{n}d',
      'view.label': 'View options',
      'view.hideArchived': 'Hide archived',
      'view.showArchived': 'Show archived',
      'view.onlyArchived': 'Only archived',
      'add.label': 'Add workspace',
      'empty.all': 'No workspaces yet',
      'empty.root': 'No sub-workspaces under this root',
      'empty.search': 'No sessions match',
    }
    const zh = {
      'scope.all': '全部工作区',
      'scope.title': '工作区范围',
      'scope.setRoot': '以此工作区为根节点',
      'scope.exit': '退出根节点视图',
      'action.newSession': '新会话',
      'action.addSub': '添加子工作区…',
      'action.menu.aria': '{name} 的操作',
      'action.session.aria': '{name} 的操作',
      'action.split.aria': '{name} 的更多操作',
      'action.unarchive': '取消归档',
      'action.archive': '归档会话',
      'action.pin': '置顶会话',
      'action.unpin': '取消置顶',
      'menu.rename': '重命名工作区',
      'menu.delete': '删除工作区',
      'menu.delete.description': '仅移除工作区登记；目录、文件与全部会话日志都会保留。',
      'dialog.cancel': '取消',
      'dialog.save': '保存',
      'dialog.delete': '删除',
      'dialog.rename.placeholder': '工作区标题',
      'picker.title': '添加子工作区',
      'picker.description': '选择“{name}”下的一个目录，把它登记为新工作区。',
      'picker.selectCurrent': '选择此文件夹',
      'picker.up': '上一级',
      'picker.empty': '这里没有子目录',
      'picker.native': '用系统选择器选取…',
      'picker.registered': '该目录已经是工作区',
      'picker.openExisting': '打开它',
      'picker.notUnder': '所选目录不在“{name}”之下。',
      'picker.parentSelf': '请选择“{name}”内部的目录，而不是它本身。',
      'picker.confirm': '添加',
      'picker.openAfter': '添加后打开新会话',
      'notice.outOfScope': '当前会话属于「{name}」，不在所选根节点范围内。',
      'notice.viewAll': '查看全部工作区',
      'notice.toWorkspace': '切到「{name}」',
      'notice.rootLost': '根节点工作区已不存在，已显示全部工作区。',
      'notice.subAdded': '已添加“{name}”为工作区。',
      'notice.loadFailed': '目录读取失败：{message}',
      'notice.archiveActive': '会话仍有工作运行，未归档。',
      'search.placeholder': '搜索会话',
      'search.all': '搜索全部工作区',
      'search.inScope': '仅当前范围',
      'group.ungrouped': '未归属',
      'group.showMore': '再显示 {n} 条',
      'group.collapse': '收起',
      'session.new': '新会话',
      'session.untitled': '未命名',
      'row.pinned': '已置顶',
      'toast.archivedNotOpenable': '已归档的会话不能打开，请先取消归档。',
      'status.waitingApproval': '等待审批',
      'status.planReview': '计划待审',
      'status.waitingAnswer': '等待回答',
      'status.failed': '失败',
      'status.unread': '未读完成提醒',
      'status.running': '运行中',
      'status.idle': '空闲',
      'status.compact.approval': '待批准',
      'status.compact.planReview': '计划待审',
      'status.compact.answer': '待回答',
      'time.now': '刚刚',
      'time.min': '{n}分钟',
      'time.hour': '{n}小时',
      'time.day': '{n}天',
      'view.label': '视图选项',
      'view.hideArchived': '隐藏已归档',
      'view.showArchived': '显示已归档',
      'view.onlyArchived': '仅显示已归档',
      'add.label': '添加工作区',
      'empty.all': '还没有工作区',
      'empty.root': '该根节点下没有子工作区',
      'empty.search': '没有匹配的会话',
    }

    const cx = (...parts) => parts.filter(Boolean).join(' ')

    // ---------- pure helpers ----------

    // Compare Windows spellings case-insensitively, but never change display or RPC paths.
    function folderPath(path) {
      const normalized = displayPath(path)
      return /^[A-Za-z]:[/\\]/.test(path) || normalized.startsWith('//')
        ? normalized.toLowerCase() : normalized
    }

    function displayPath(path) {
      const windows = /^[A-Za-z]:[/\\]/.test(path) || path.startsWith('\\\\') || path.startsWith('//')
      return (windows ? path.replaceAll('\\', '/') : path).replace(/\/+$/, '')
    }

    /** Nearest registered ancestor path (same rule as the shipped tree). */
    function owningParentFolder(path, parents) {
      const child = folderPath(path)
      let owner = undefined
      let length = -1
      for (const parent of parents) {
        const root = folderPath(parent)
        if (root.length > length && child !== root && child.startsWith(`${root}/`)) {
          owner = parent
          length = root.length
        }
      }
      return owner
    }

    function basename(path) {
      const cleaned = displayPath(path)
      const index = Math.max(cleaned.lastIndexOf('/'), cleaned.lastIndexOf('\\'))
      const base = index >= 0 ? cleaned.slice(index + 1) : cleaned
      return base || cleaned || path
    }

    function displayTitle(workspace) {
      return workspace.title && workspace.title !== ''
        ? workspace.title
        : basename(workspace.path)
    }

    function sid(summary) { return summary.id ?? summary.sessionId }
    function stitle(summary) { return summary.displayTitle ?? summary.title ?? '' }

    function errText(err) {
      if (err === undefined || err === null) return 'Unknown error'
      if (typeof err === 'string') return err
      if (err.rpcError?.message) return err.rpcError.message
      return err.message ?? String(err)
    }

    function currentRowSessionId(list) {
      const byId = list?.byId ?? {}
      let session = Object.values(byId).find(row => (row.retainedBy?.mainView ?? 0) > 0)
      const seen = new Set()
      while (
        session !== undefined
        && (session.origin === 'subagent' || session.origin === 'side')
        && session.parentId !== undefined
        && !seen.has(sid(session))
      ) {
        seen.add(sid(session))
        const parent = byId[session.parentId]
        if (parent === undefined) break
        session = parent
      }
      return session === undefined ? undefined : sid(session)
    }

    function sessionVisible(summary, current, archivedSet, archivedFilter) {
      if (summary.origin === 'subagent' || summary.origin === 'side') return false
      const id = sid(summary)
      if (summary.blank && id !== current) return false
      if (archivedFilter === 'default') return !archivedSet.has(id)
      if (archivedFilter === 'only') return archivedSet.has(id)
      return true
    }

    function timeLabel(updatedAt, now, t) {
      const diff = Math.max(0, now - (updatedAt ?? 0))
      const minutes = Math.floor(diff / 60000)
      if (minutes < 1) return t('time.now')
      if (minutes < 60) return t('time.min', { n: minutes })
      const hours = Math.floor(minutes / 60)
      if (hours < 24) return t('time.hour', { n: hours })
      const days = Math.floor(hours / 24)
      if (days < 7) return t('time.day', { n: days })
      const d = new Date(updatedAt)
      return `${d.getMonth() + 1}/${d.getDate()}`
    }

    function sessionStatuses(node, t) {
      let pending
      if (node.pendingInteraction === 'approval') {
        pending = { state: 'warning', label: t('status.waitingApproval'), trailingLabel: t('status.compact.approval') }
      } else if (node.pendingInteraction === 'plan-review') {
        pending = { state: 'warning', label: t('status.planReview'), trailingLabel: t('status.compact.planReview') }
      } else if (node.pendingInteraction === 'question') {
        pending = { state: 'warning', label: t('status.waitingAnswer'), trailingLabel: t('status.compact.answer') }
      }
      const completion = node.failed
        ? { state: 'error', label: t('status.failed') }
        : { state: 'done', label: t('status.unread') }
      const unread = node.completed ? [completion] : []
      if (pending !== undefined) return [pending, ...unread]
      if (node.running) return [{ state: 'ongoing', label: t('status.running') }, ...unread]
      if (node.completed) return [completion]
      return [{ state: 'idle', label: t('status.idle') }]
    }

    function toNode(summary, statuses, pinnedSet, archivedSet) {
      const id = sid(summary)
      const status = statuses?.get(id)
      const kind = status?.pendingInteraction?.kind
      return {
        id,
        title: stitle(summary),
        blank: summary.blank === true,
        running: status?.running ?? summary.running === true,
        pendingInteraction: kind === 'approval' || kind === 'plan-review' || kind === 'question' ? kind : undefined,
        completed: status?.completionUnread === true,
        failed: status?.completionFailed === true,
        pinned: pinnedSet.has(id),
        archived: archivedSet.has(id),
        updatedAt: summary.updatedAt ?? 0,
        cwd: summary.cwd,
      }
    }

    function orderNodes(nodes, pinnedOrder) {
      const pinned = nodes.filter(n => n.pinned && !n.archived)
      pinned.sort((a, b) => pinnedOrder.indexOf(a.id) - pinnedOrder.indexOf(b.id))
      const rest = nodes.filter(n => !(n.pinned && !n.archived))
      rest.sort((a, b) => b.updatedAt - a.updatedAt || (a.id < b.id ? -1 : 1))
      return [...pinned, ...rest]
    }

    // ---------- persisted view state ----------

    const VIEW_KEY = '@local/workspace-tree-root:view'
    function loadView() {
      try {
        const raw = window.localStorage.getItem(VIEW_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        return {
          root: typeof parsed.root === 'string' ? parsed.root : 'all',
          expanded: Array.isArray(parsed.expanded) ? parsed.expanded.filter(x => typeof x === 'string') : [],
          filter: parsed.filter === 'show' || parsed.filter === 'only' ? parsed.filter : 'default',
        }
      } catch {
        return null
      }
    }
    function saveView(view) {
      try { window.localStorage.setItem(VIEW_KEY, JSON.stringify(view)) } catch { /* storage unavailable */ }
    }

    /** Stable pass-through selector. */
    const identity = value => value

    /** uSES over a STABLE {getSnapshot, subscribe} source; memoized so rows do not resubscribe every render. */
    function useSource(source, select) {
      const subscribe = useCallback(callback => source.subscribe(callback), [source])
      const getSnapshot = useCallback(() => select(source.getSnapshot()), [source, select])
      if (typeof React.useSyncExternalStore === 'function') {
        return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
      }
      const [value, setValue] = useState(getSnapshot)
      useEffect(() => subscribe(() => setValue(getSnapshot())), [subscribe, getSnapshot])
      return value
    }

    const SESSION_WATERMARK_BASE = 5
    const EMPTY_ACTIONS = []

    // ---------- row components ----------

    function StatusDots({ statuses, t }) {
      return h(React.Fragment, null,
        h(StateDot, { state: statuses[0].state }),
        statuses.map(status => h('span', { className: 'wtr-visuallyHidden', key: status.label }, status.label)),
      )
    }

    function SessionRow(props) {
      const {
        node, depth, currentId, now, t, renderFactorySlot, useContextMenu,
        useContextMenuOpener, openSession, pinSession, unpinSession, archiveSession, showToast,
      } = props
      const { getTriggerProps } = useContextMenu()
      const menuOpener = useId()
      const menuOpen = useContextMenuOpener(opener => opener === menuOpener)
      const title = node.blank ? t('session.new') : (node.title || t('session.untitled'))
      const statuses = sessionStatuses(node, t)
      const primary = statuses[0]
      const showStatus = primary.state !== 'idle'
      const open = () => {
        if (node.archived) { showToast(t('toast.archivedNotOpenable')); return }
        openSession(node.id)
      }
      const togglePin = () => {
        const operation = node.pinned ? unpinSession : pinSession
        operation(node.id).catch(err => showToast(errText(err)))
      }
      const archive = () => {
        archiveSession(node.id).catch((err) => {
          const code = err?.rpcError?.code ?? err?.code
          if (code === 'workspace/session-active') { showToast(t('notice.archiveActive')); return }
          showToast(errText(err))
        })
      }
      return h('div', {
        className: cx(
          'wtr-row', 'wtr-session',
          node.id === currentId && 'wtr-selected',
          menuOpen && 'wtr-menuOpen',
          node.archived && 'wtr-archived',
        ),
        role: 'treeitem',
        'aria-selected': node.id === currentId,
        // Same level as its Workspace's child directories: the row starts at
        // the directory-icon column so the conversation's visible left edge
        // (its title) lines up with those folder icons. The status dot is an
        // out-of-flow gutter marker and never shifts the title.
        style: { '--wtr-indent': `${((depth ?? 0) + 1) * 12}px` },
        tabIndex: 0,
        onClick: open,
        ...getTriggerProps(
          node.blank
            ? undefined
            : { kind: 'session', value: { sessionId: node.id, displayTitle: node.title } },
          {
            onKeyDown: (event) => {
              if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
              if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
              event.preventDefault()
              open()
            },
          },
          menuOpener,
        ),
      },
      !node.archived && !node.blank && showStatus && h('span', { className: 'wtr-dot' },
        h(StatusDots, { statuses, t })),
      h('span', { className: cx('wtr-title'), title: node.title || '' }, title),
      !node.blank && h('span', { className: 'wtr-resting' },
        h('span', { className: 'wtr-time' }, primary.trailingLabel ?? timeLabel(node.updatedAt, now, t)),
        node.pinned && !node.archived && h('span', {
          className: 'wtr-pin', role: 'img', 'aria-label': t('row.pinned'), title: t('row.pinned'),
        }, h(IconPinFillRegular, { size: 14 }))),
      !node.blank && h('span', { className: 'wtr-rowActions', onClick: e => e.stopPropagation() },
        renderFactorySlot('contextMenu.button', {
          target: { kind: 'session', value: { sessionId: node.id, displayTitle: node.title } },
          label: t('action.session.aria', { name: title }),
          size: 'row',
          opener: menuOpener,
        }),
        h('span', { className: 'wtr-quick' },
          !node.archived && h(Tooltip, { label: t('action.archive'), side: 'bottom', delayMs: 500, portal: true },
            h('button', {
              type: 'button', className: 'wtr-iconBtn',
              'aria-label': t('action.archive'),
              onClick: (e) => { e.stopPropagation(); archive() },
            }, h(IconArchiveOutlineRegular, { size: 14 }))),
          !node.archived && h(Tooltip, { label: node.pinned ? t('action.unpin') : t('action.pin'), side: 'bottom', delayMs: 500, portal: true },
            h('button', {
              type: 'button', className: 'wtr-iconBtn',
              'aria-label': node.pinned ? t('action.unpin') : t('action.pin'),
              onClick: (e) => { e.stopPropagation(); togglePin() },
            }, h(node.pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 14 }))))),
      )
    }

    /** Workspace row: expander, label, ＋ New Session, ▾ split menu, ⋯ menu. */
    function WorkspaceRow(props) {
      const {
        group, depth, isRoot, currentDescendant, onToggle, onNewSession, onAddSub, onSetRoot,
        t, resolveMenu, useWorkspaceAccess, onWorkspaceAction, showToast,
        reveal, onRevealed,
      } = props
      const [moreOpen, setMoreOpen] = useState(false)
      const [splitOpen, setSplitOpen] = useState(false)
      const [resolution, setResolution] = useState(null)
      const resolutionRef = useRef(null)
      const rowRef = useRef(null)
      const canCreate = useWorkspaceAccess(group.workspaceId, 'session/create')
      const canRename = useWorkspaceAccess(group.workspaceId, 'workspace/rename')
      const canDelete = useWorkspaceAccess(group.workspaceId, 'workspace/delete')

      useEffect(() => {
        if (!reveal) return
        rowRef.current?.scrollIntoView({ block: 'nearest' })
        onRevealed?.()
      }, [reveal, onRevealed])

      // dispose a menu resolution when the row unmounts with its menu open
      useEffect(() => () => {
        resolutionRef.current?.dispose()
        resolutionRef.current = null
      }, [])

      const subscribe = useCallback((callback) => {
        if (resolution === null) return () => {}
        return resolution.source.subscribe(callback)
      }, [resolution])
      const getActions = useCallback(() => (
        resolution === null ? EMPTY_ACTIONS : resolution.source.getSnapshot()
      ), [resolution])
      const actionSource = useMemo(() => ({ subscribe, getSnapshot: getActions }), [subscribe, getActions])
      const actionView = useSource(actionSource, identity)

      const openMore = () => {
        resolutionRef.current?.dispose()
        resolutionRef.current = null
        const res = resolveMenu({
          kind: 'workspace',
          value: { workspaceId: group.workspaceId, path: group.path, displayTitle: group.label },
        })
        resolutionRef.current = res
        setResolution(res)
        setMoreOpen(true)
      }
      const closeMore = () => {
        setMoreOpen(false)
        resolutionRef.current?.dispose()
        resolutionRef.current = null
        setResolution(null)
      }

      const toEntries = actions => actions.flatMap((action, index) => [
        ...(index && action.separatorBefore ? [{ type: 'separator', id: `sep:${action.id}` }] : []),
        {
          id: action.id,
          label: action.label,
          disabled: action.disabled,
          danger: action.danger,
          ...(action.children ? { submenu: toEntries(action.children) } : {}),
        },
      ])

      const menuItems = useMemo(() => {
        const items = []
        items.push({ id: 'wtr.addSub', label: t('action.addSub') })
        items.push({ id: 'wtr.setRoot', label: isRoot ? t('scope.exit') : t('scope.setRoot') })
        const pluginEntries = toEntries(actionView
          .filter(action => !/^workspace\.(rename|delete)(?:\/|$)/.test(action.id))
        )
        if (pluginEntries.length > 0) {
          items.push({ type: 'separator', id: 'wtr.plugin-sep' })
          items.push(...pluginEntries)
        }
        if (canRename || canDelete) {
          items.push({ type: 'separator', id: 'wtr.mgmt-sep' })
          if (canRename) {
            items.push({ id: 'wtr.rename', label: t('menu.rename'), icon: h(IconEditOutlineRegular, null) })
          }
          if (canDelete) {
            items.push({ id: 'wtr.delete', label: t('menu.delete'), icon: h(IconTrashOutlineRegular, null), danger: true })
          }
        }
        return items
      }, [actionView, isRoot, canRename, canDelete, t])

      const onMoreSelect = (id) => {
        // DSH drops callbacks on dispose. Select external actions before closing.
        if (!['wtr.addSub', 'wtr.setRoot', 'wtr.rename', 'wtr.delete'].includes(id)) {
          try { resolution?.select(id) } catch (err) { showToast(errText(err)) }
          finally { closeMore() }
          return
        }
        closeMore()
        if (id === 'wtr.addSub') { onAddSub(group.workspaceId); return }
        if (id === 'wtr.setRoot') { onSetRoot(isRoot ? 'all' : group.workspaceId); return }
        if (id === 'wtr.rename') { onWorkspaceAction('rename', group); return }
        if (id === 'wtr.delete') { onWorkspaceAction('delete', group); return }
      }

      const active = currentDescendant || (group.expanded && group.containsCurrent)
      return h('div', {
        ref: rowRef,
        className: cx('wtr-row', 'wtr-ws', active && 'wtr-folderActiveRow', moreOpen && 'wtr-menuOpen'),
        role: 'treeitem',
        'aria-expanded': group.expanded,
        style: { '--wtr-indent': `${depth * 12}px` },
        onClick: onToggle,
        onContextMenu: (event) => { event.preventDefault(); openMore() },
      },
      h('span', { className: cx('wtr-slot', 'wtr-folder', active && 'wtr-folderActive') },
        h(group.expanded ? IconFolderOpenRegular : IconFolderCloseRegular, null)),
      h('span', { className: 'wtr-chevron' },
        h(IconTriangleRightFillRegular, { className: cx('wtr-arrow', group.expanded && 'wtr-arrowOpen') })),
      h('span', { className: 'wtr-wsText' },
        h('span', { className: 'wtr-title', title: group.path }, group.label)),
      h('span', { className: 'wtr-rowActions', onClick: e => e.stopPropagation() },
        canCreate && h(Tooltip, { label: t('action.newSession'), side: 'bottom', align: 'end', delayMs: 500, portal: true },
          h('button', {
            type: 'button', className: 'wtr-iconBtn',
            'aria-label': t('action.newSession'),
            onClick: (e) => { e.stopPropagation(); onNewSession(group.workspaceId) },
          }, h(IconNewChatOutlineRegular, { size: 14 }))),
        h(Menu, {
          open: splitOpen,
          onClose: () => setSplitOpen(false),
          side: 'bottom',
          align: 'end',
          portal: true,
          dense: true,
          items: [
            ...(canCreate ? [{ id: 'new', label: t('action.newSession') }] : []),
            { id: 'addSub', label: t('action.addSub') },
          ],
          onSelect: (id) => {
            setSplitOpen(false)
            if (id === 'new') onNewSession(group.workspaceId)
            else onAddSub(group.workspaceId)
          },
          anchor: h('button', {
            type: 'button', className: 'wtr-iconBtn',
            'aria-label': t('action.split.aria', { name: group.label }),
            'aria-expanded': splitOpen,
            onClick: (e) => { e.stopPropagation(); setSplitOpen(v => !v) },
          }, h(IconTriangleRightFillRegular, { size: 10, className: 'wtr-splitArrow' })),
        }),
        h(Menu, {
          open: moreOpen,
          onClose: closeMore,
          side: 'bottom',
          align: 'end',
          portal: true,
          dense: true,
          items: menuItems,
          onSelect: onMoreSelect,
          anchor: h('button', {
            type: 'button', className: cx('wtr-iconBtn', 'wtr-more'),
            'aria-label': t('action.menu.aria', { name: group.label }),
            'aria-expanded': moreOpen,
            onClick: (e) => { e.stopPropagation(); if (moreOpen) closeMore(); else openMore() },
          }, '⋯'),
        })),
      )
    }

    // ---------- sub-workspace picker ----------

    function childOf(path, parentKey) {
      const key = folderPath(path)
      return key.startsWith(`${parentKey}/`) && !key.split('/').includes('..')
    }

    function SubWorkspacePicker(props) {
      const { parent, workspaces, t, listDirectory, pickDirectory, createWorkspace, startSession, onClose, onCreated } = props
      const parentNorm = folderPath(parent.path)
      const parentLabel = displayTitle(parent)
      const [currentPath, setCurrentPath] = useState(parent.path)
      const [entries, setEntries] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState(null)
      const [mode, setMode] = useState('addAndOpen')
      const [busy, setBusy] = useState(false)
      const [registered, setRegistered] = useState(null)

      useEffect(() => {
        const controller = new AbortController()
        setLoading(true)
        setEntries(null)
        setError(null)
        listDirectory(currentPath, controller.signal).then((listing) => {
          if (controller.signal.aborted) return
          // DirectoryListing contains directories only. The host supplies the absolute path.
          const dirs = listing.entries.filter(entry => typeof entry.path === 'string'
            && childOf(entry.path, folderPath(currentPath)))
          setEntries(dirs)
          setLoading(false)
        }).catch((err) => {
          if (controller.signal.aborted) return
          setError(t('notice.loadFailed', { message: errText(err) }))
          setLoading(false)
        })
        return () => { controller.abort() }
      }, [currentPath, listDirectory, t])

      const canUp = folderPath(currentPath) !== parentNorm
      const selectable = childOf(currentPath, parentNorm) && !busy

      const confirm = async () => {
        if (!selectable) return
        setBusy(true)
        setError(null)
        const norm = folderPath(currentPath)
        const existing = workspaces.find(w => folderPath(w.path) === norm)
        if (existing !== undefined) {
          setRegistered(existing)
          setBusy(false)
          return
        }
        try {
          const view = await createWorkspace({ path: currentPath })
          onCreated(view, mode === 'addAndOpen')
        } catch (err) {
          setError(errText(err))
          setBusy(false)
        }
      }

      const pickNative = async () => {
        try {
          const path = await pickDirectory()
          if (path === null || path === undefined) return
          const norm = folderPath(path)
          if (norm === parentNorm) { setError(t('picker.parentSelf')); return }
          if (!childOf(path, parentNorm)) { setError(t('picker.notUnder', { name: parentLabel })); return }
          setCurrentPath(path)
          setRegistered(null)
        } catch (err) {
          setError(errText(err))
        }
      }

      const openExisting = () => {
        if (registered !== null) startSession(registered.workspaceId)
        onClose()
      }

      return h(Modal, {
        open: true,
        onClose,
        title: t('picker.title'),
        closeLabel: t('dialog.cancel'),
        description: t('picker.description', { name: parentLabel }),
        footer: h('div', { className: 'wtr-modalFooter' },
          h('label', { className: 'wtr-mode' },
            h('input', {
              type: 'checkbox',
              checked: mode === 'addAndOpen',
              onChange: e => setMode(e.target.checked ? 'addAndOpen' : 'addOnly'),
            }),
            t('picker.openAfter')),
          h('button', { type: 'button', className: 'wtr-btn', onClick: onClose }, t('dialog.cancel')),
          h('button', {
            type: 'button', className: cx('wtr-btn', 'wtr-btnPrimary'),
            disabled: !selectable,
            onClick: () => { void confirm() },
            'data-modal-autofocus': true,
          }, t('picker.confirm'))),
      },
      h('div', { className: 'wtr-pickerBody' },
        h('div', { className: 'wtr-pickerPath' },
          h('span', { className: 'wtr-pickerPathText', title: currentPath }, currentPath),
          canUp && h('button', {
            type: 'button', className: 'wtr-btn', disabled: busy,
            onClick: () => {
              const p = displayPath(currentPath)
              const up = p.slice(0, p.lastIndexOf('/'))
              setCurrentPath(childOf(up, parentNorm) ? up : parent.path)
              setRegistered(null)
            },
          }, `↑ ${t('picker.up')}`),
          h('button', {
            type: 'button', className: 'wtr-btn', disabled: busy,
            onClick: () => { void pickNative() },
          }, t('picker.native'))),
        error !== null && h('div', { className: 'wtr-pickerError' },
          h(IconWarningOutlineRegular, { size: 14 }), ' ', error),
        registered !== null && h('div', { className: 'wtr-pickerRegistered' },
          t('picker.registered'),
          h('button', { type: 'button', className: 'wtr-btn', onClick: openExisting }, t('picker.openExisting'))),
        loading && h('div', { className: 'wtr-pickerEmpty' }, '…'),
        !loading && entries !== null && entries.length === 0 && h('div', { className: 'wtr-pickerEmpty' }, t('picker.empty')),
        !loading && entries !== null && entries.length > 0 && h('div', { className: 'wtr-dirList' },
          entries.map(({ name, path }) => h('button', {
            key: path, type: 'button', className: 'wtr-dirRow', disabled: busy,
            onClick: () => { setCurrentPath(path); setRegistered(null) },
          }, h(IconFolderCloseRegular, { size: 14 }), h('span', null, name)))),
        selectable && h('div', { className: 'wtr-pickerSelect' },
          h('button', {
            type: 'button', className: cx('wtr-btn', 'wtr-btnPrimary'), disabled: busy,
            onClick: () => { void confirm() },
          }, t('picker.selectCurrent'))),
      ))
    }

    // ---------- workspace rename/delete dialogs ----------

    function RenameWorkspaceDialog({ action, t, renameWorkspace, onClose, onDone }) {
      const [value, setValue] = useState(action.storedTitle ?? '')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const submit = async () => {
        setBusy(true)
        setError(null)
        try {
          await renameWorkspace(action.workspaceId, value.trim())
          onDone()
        } catch (err) {
          setError(errText(err))
          setBusy(false)
        }
      }
      return h(Modal, {
        open: true, onClose, title: t('menu.rename'), closeLabel: t('dialog.cancel'),
        footer: h('div', { className: 'wtr-modalFooter' },
          h('button', { type: 'button', className: 'wtr-btn', onClick: onClose }, t('dialog.cancel')),
          h('button', {
            type: 'button', className: cx('wtr-btn', 'wtr-btnPrimary'),
            disabled: busy || value.trim() === '',
            onClick: () => { void submit() },
          }, t('dialog.save'))),
      },
      error !== null && h('div', { className: 'wtr-pickerError' }, h(IconWarningOutlineRegular, { size: 14 }), ' ', error),
      h('input', {
        className: 'wtr-input', type: 'text', value,
        placeholder: t('dialog.rename.placeholder'),
        'data-modal-autofocus': true,
        onChange: e => setValue(e.target.value),
        onKeyDown: (e) => { if (e.key === 'Enter' && value.trim() !== '') { void submit() } },
      }))
    }

    function DeleteWorkspaceDialog({ action, t, deleteWorkspace, onClose, onDone }) {
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState(null)
      const submit = async () => {
        setBusy(true)
        setError(null)
        try {
          await deleteWorkspace(action.workspaceId)
          onDone()
        } catch (err) {
          setError(errText(err))
          setBusy(false)
        }
      }
      return h(Modal, {
        open: true, onClose, title: t('menu.delete'), closeLabel: t('dialog.cancel'),
        tone: 'warning', description: t('menu.delete.description'),
        footer: h('div', { className: 'wtr-modalFooter' },
          h('button', { type: 'button', className: 'wtr-btn', onClick: onClose }, t('dialog.cancel')),
          h('button', {
            type: 'button', className: cx('wtr-btn', 'wtr-btnDanger'),
            disabled: busy, onClick: () => { void submit() },
          }, t('dialog.delete'))),
      },
      error !== null && h('div', { className: 'wtr-pickerError' }, h(IconWarningOutlineRegular, { size: 14 }), ' ', error))
    }

    // ---------- main region ----------

    /** Diagnostic boundary: a render failure would otherwise blank the slot. */
    class WtrBoundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }

      static getDerivedStateFromError(error) {
        return { error }
      }

      componentDidCatch(error) {
        console.error('[workspace-tree-root] render failed:', error)
      }

      render() {
        if (this.state.error !== null) {
          return h('div', { className: 'wtr-empty' },
            'workspace-tree-root error: ',
            String(this.state.error?.message ?? this.state.error),
            h('div', { className: 'wtr-stack' },
              String(this.state.error?.stack ?? '').split('\n').slice(0, 14).join('\n')))
        }
        return this.props.children
      }
    }

    function RootScopedBrowser(props) {
      const {
        wide, expandSidebar, t, useWorkspaces, useSessions, useSessionStatus, usePanelInfo,
        useContextMenu, useContextMenuOpener, useSectionScroller, renderFactorySlot,
        useWorkspaceAccess,
        startSession, openSession, createWorkspace, renameWorkspace, deleteWorkspace,
        listDirectory, pickDirectory, resolveMenu, pinSession, unpinSession, archiveSession, unarchiveSession,
      } = props

      const initialView = useMemo(loadView, [])
      const [root, setRootState] = useState(initialView?.root ?? 'all')
      const [expandedSet, setExpandedSet] = useState(() => new Set(initialView?.expanded ?? ['ungrouped']))
      const [archivedFilter, setArchivedFilter] = useState(initialView?.filter ?? 'default')
      const [searchOpen, setSearchOpen] = useState(false)
      const [searchAll, setSearchAll] = useState(false)
      const [query, setQuery] = useState('')
      const [subPicker, setSubPicker] = useState(null)
      const [wsAction, setWsAction] = useState(null)
      const [marks, setMarks] = useState({})
      const [revealId, setRevealId] = useState(null)
      const [toast, setToast] = useState(null)
      const [scopeOpen, setScopeOpen] = useState(false)
      const [viewOpen, setViewOpen] = useState(false)

      const showToast = useCallback((text) => {
        setToast({ text, seq: Date.now() })
      }, [])
      const clearReveal = useCallback(() => setRevealId(null), [])
      useEffect(() => {
        if (toast === null) return
        const timer = window.setTimeout(() => setToast(null), 4000)
        return () => window.clearTimeout(timer)
      }, [toast])

      const wsSnap = useWorkspaces(s => s)
      const items = wsSnap?.items ?? []
      const pinnedOrder = wsSnap?.pinnedSessionIds ?? []
      const pinnedSet = useMemo(() => new Set(pinnedOrder), [pinnedOrder])
      const archivedSet = useMemo(() => new Set(wsSnap?.archivedSessionIds ?? []), [wsSnap?.archivedSessionIds])

      const rawList = useSessions(s => s)
      const byId = useMemo(() => {
        if (rawList?.byId !== undefined) return rawList.byId
        if (Array.isArray(rawList?.items)) {
          return Object.fromEntries(rawList.items.map(s => [sid(s), s]))
        }
        return {}
      }, [rawList])

      const rawStatuses = useSessionStatus(s => s)
      const statuses = useMemo(() => {
        if (rawStatuses instanceof Map) return rawStatuses
        if (rawStatuses && typeof rawStatuses === 'object') return new Map(Object.entries(rawStatuses))
        return new Map()
      }, [rawStatuses])

      const panelActive = usePanelInfo ? usePanelInfo(info => info?.activePanelId != null) : false
      const current = useMemo(() => (panelActive ? undefined : currentRowSessionId(rawList)), [panelActive, rawList])

      // path-derived parent map
      const parents = useMemo(() => {
        const keysByPath = new Map(items.map(w => [w.path, w.workspaceId]))
        const paths = [...keysByPath.keys()]
        return new Map(items.map((w) => {
          const ownerPath = owningParentFolder(w.path, paths)
          return [w.workspaceId, ownerPath === undefined ? undefined : keysByPath.get(ownerPath)]
        }))
      }, [items])

      const inScope = useCallback((workspaceId) => {
        if (root === 'all') return true
        let cur = workspaceId
        const seen = new Set()
        while (cur !== undefined && !seen.has(cur)) {
          if (cur === root) return true
          seen.add(cur)
          cur = parents.get(cur)
        }
        return false
      }, [root, parents])

      const owningMap = useMemo(() => {
        const map = new Map()
        for (const w of items) for (const id of w.sessionIds) if (!map.has(id)) map.set(id, w.workspaceId)
        return map
      }, [items])

      const setRoot = useCallback((next) => {
        setRootState(next)
        if (next !== 'all') {
          setExpandedSet(prev => {
            const added = new Set(prev)
            let cur = next
            const seen = new Set()
            while (cur !== undefined && !seen.has(cur)) {
              added.add(cur)
              seen.add(cur)
              cur = parents.get(cur)
            }
            return added
          })
        }
      }, [parents])

      // root validity
      useEffect(() => {
        if (root === 'all' || wsSnap?.phase !== 'ready' || wsSnap.state !== 'idle') return
        if (!items.some(w => w.workspaceId === root)) {
          setRootState('all')
          showToast(t('notice.rootLost'))
        }
      }, [root, items, wsSnap?.phase, wsSnap?.state, showToast, t])

      // Expand the current Session's Workspace chain ONCE per selection change.
      // It must not depend on `expandedSet`: doing so would re-open a group the
      // user just collapsed (the collapse would appear to fail).
      const autoExpandedFor = useRef(null)
      useEffect(() => {
        if (current === undefined) {
          autoExpandedFor.current = null
          return
        }
        const key = owningMap.get(current)
        if (key === undefined || autoExpandedFor.current === current) return
        autoExpandedFor.current = current
        setExpandedSet((prev) => {
          if (prev.has(key)) return prev
          const next = new Set(prev)
          let cur = key
          const seen = new Set()
          while (cur !== undefined && !seen.has(cur)) {
            next.add(cur)
            seen.add(cur)
            cur = parents.get(cur)
          }
          return next
        })
      }, [current, owningMap, parents])

      // persistence
      useEffect(() => {
        saveView({ root, expanded: [...expandedSet], filter: archivedFilter })
      }, [root, expandedSet, archivedFilter])

      const setGroupExpanded = useCallback((key, expanded) => {
        setExpandedSet((prev) => {
          const next = new Set(prev)
          if (expanded) next.add(key)
          else {
            next.delete(key)
            // collapsing a group also collapses its descendants
            for (const id of next) {
              let cur = parents.get(id)
              while (cur !== undefined) {
                if (cur === key) { next.delete(id); break }
                cur = parents.get(cur)
              }
            }
          }
          return next
        })
      }, [parents])

      // groups
      const groups = useMemo(() => {
        const visible = items.filter(w => inScope(w.workspaceId))
        return visible.map((w) => {
          const sessions = w.sessionIds
            .map(id => byId[id])
            .filter(summary => summary !== undefined && sessionVisible(summary, current, archivedSet, archivedFilter))
            .map(summary => toNode(summary, statuses, pinnedSet, archivedSet))
          return {
            key: w.workspaceId,
            workspaceId: w.workspaceId,
            path: w.path,
            label: displayTitle(w),
            storedTitle: w.title,
            expanded: expandedSet.has(w.workspaceId),
            sessions: orderNodes(sessions, pinnedOrder),
            containsCurrent: owningMap.get(current) === w.workspaceId,
          }
        })
      }, [items, inScope, byId, current, archivedSet, archivedFilter, statuses, pinnedSet, pinnedOrder, expandedSet, owningMap])

      const childrenByParent = useMemo(() => {
        const rendered = new Set(groups.map(g => g.key))
        const orderIndex = new Map(items.map((w, i) => [w.workspaceId, i]))
        const children = new Map()
        for (const group of groups) {
          let parent = parents.get(group.workspaceId)
          while (parent !== undefined && !rendered.has(parent)) parent = parents.get(parent)
          const arr = children.get(parent) ?? []
          arr.push(group)
          children.set(parent, arr)
        }
        for (const arr of children.values()) arr.sort((a, b) => orderIndex.get(a.workspaceId) - orderIndex.get(b.workspaceId))
        return children
      }, [groups, parents, items])

      const rootGroups = childrenByParent.get(undefined) ?? []

      // ungrouped sessions (only in the All view)
      const ungrouped = useMemo(() => {
        if (root !== 'all') return []
        const sessions = Object.values(byId)
          .filter(summary => !owningMap.has(sid(summary)) && sessionVisible(summary, current, archivedSet, archivedFilter))
          .map(summary => toNode(summary, statuses, pinnedSet, archivedSet))
        return orderNodes(sessions, pinnedOrder)
      }, [root, byId, owningMap, current, archivedSet, archivedFilter, statuses, pinnedSet, pinnedOrder])

      const currentGroupKey = current === undefined ? undefined : owningMap.get(current)
      const currentOutOfScope = currentGroupKey !== undefined && !inScope(currentGroupKey)
      const currentGroupLabel = currentGroupKey === undefined
        ? undefined
        : displayTitle(items.find(w => w.workspaceId === currentGroupKey) ?? { path: '' })

      const rootWorkspace = root === 'all' ? undefined : items.find(w => w.workspaceId === root)

      // Ancestor chain of the current Session's Workspace, for folder highlight.
      const descendantCurrent = useMemo(() => {
        const set = new Set()
        let cur = owningMap.get(current)
        while (cur !== undefined) {
          set.add(cur)
          cur = parents.get(cur)
        }
        return set
      }, [parents, owningMap, current])

      // search
      const results = useMemo(() => {
        const q = query.trim().toLowerCase()
        if (q === '') return []
        const out = []
        for (const summary of Object.values(byId)) {
          if (summary === undefined) continue
          if (!sessionVisible(summary, current, archivedSet, archivedFilter)) continue
          const wsKey = owningMap.get(sid(summary))
          const scoped = searchAll
            ? true
            : (wsKey === undefined ? root === 'all' : inScope(wsKey))
          if (!scoped) continue
          const title = stitle(summary).toLowerCase()
          const wsLabel = wsKey === undefined
            ? t('group.ungrouped').toLowerCase()
            : (displayTitle(items.find(w => w.workspaceId === wsKey) ?? { path: '' }).toLowerCase())
          if (!title.includes(q) && !wsLabel.includes(q) && !sid(summary).toLowerCase().includes(q)) continue
          out.push({
            summary,
            wsKey,
            rank: title.startsWith(q) ? 0 : title.includes(q) ? 1 : 2,
          })
        }
        out.sort((a, b) => a.rank - b.rank || (b.summary.updatedAt ?? 0) - (a.summary.updatedAt ?? 0))
        return out.slice(0, 20)
      }, [byId, query, current, archivedSet, archivedFilter, searchAll, root, inScope, owningMap, items, t])

      const openSearchResult = (result) => {
        const node = toNode(result.summary, statuses, pinnedSet, archivedSet)
        if (node.archived) {
          showToast(t('toast.archivedNotOpenable'))
          return
        }
        if (!inScope(result.wsKey)) {
          setRoot('all')
          setExpandedSet(prev => {
            const next = new Set(prev)
            if (result.wsKey === undefined) next.add('ungrouped')
            let cur = result.wsKey
            const seen = new Set()
            while (cur !== undefined && !seen.has(cur)) {
              next.add(cur)
              seen.add(cur)
              cur = parents.get(cur)
            }
            return next
          })
        }
        setQuery('')
        setSearchOpen(false)
        openSession(node.id)
      }

      // add-workspace: native directory picker, then register and open
      const addWorkspace = async () => {
        try {
          const path = await pickDirectory()
          if (path === null || path === undefined) return
          const view = await createWorkspace({ path })
          startSession(view.workspaceId, { clearPreviousDraft: false })
        } catch (err) {
          showToast(errText(err))
        }
      }

      // sub-workspace picker lifecycle
      const parentWorkspace = subPicker === null ? undefined : items.find(w => w.workspaceId === subPicker)
      const openSubPicker = (workspaceId) => { setSubPicker(workspaceId) }
      const handleCreated = (view, openAfter) => {
        setSubPicker(null)
        // expand the ancestor chain of the new workspace
        const paths = [...items.map(w => w.path), view.path]
        const idsByPath = new Map(items.map(w => [w.path, w.workspaceId]))
        idsByPath.set(view.path, view.workspaceId)
        const chain = new Set()
        let ownerPath = owningParentFolder(view.path, paths)
        while (ownerPath !== undefined) {
          const ownerId = idsByPath.get(ownerPath)
          if (ownerId !== undefined) chain.add(ownerId)
          ownerPath = owningParentFolder(ownerPath, paths)
        }
        setExpandedSet(prev => new Set([...prev, ...chain, view.workspaceId]))
        setRevealId(view.workspaceId)
        showToast(t('notice.subAdded', { name: displayTitle(view) }))
        if (openAfter) startSession(view.workspaceId)
      }

      // workspace dialogs
      const onWorkspaceAction = (action, group) => {
        setWsAction({ action, workspaceId: group.workspaceId, storedTitle: group.storedTitle, title: group.label })
      }
      const handleDeleted = () => {
        const id = wsAction?.workspaceId
        setWsAction(null)
        if (id !== undefined && root === id) setRootState('all')
      }

      const now = Date.now()
      const scroller = useSectionScroller ? useSectionScroller() : null

      // ---------- rendering helpers ----------

      const renderSession = (node, depth) => h(SessionRow, {
        key: node.id,
        node,
        depth,
        currentId: current,
        now,
        t,
        renderFactorySlot,
        useContextMenu,
        useContextMenuOpener,
        openSession,
        pinSession,
        unpinSession,
        archiveSession,
        showToast,
      })

      const watermarkRows = (nodes, key, base) => {
        const mark = marks[key] ?? base
        let count = 0
        const rows = []
        for (const node of nodes) {
          if (node.blank) { rows.push(node); continue }
          count += 1
          if (count <= mark) rows.push(node)
        }
        return { rows, hidden: nodes.length - rows.length, mark }
      }

      const renderGroup = (group, depth) => {
        const { rows, hidden, mark } = watermarkRows(group.sessions, group.key, SESSION_WATERMARK_BASE)
        const children = childrenByParent.get(group.key) ?? []
        const childRows = group.expanded ? children.map(child => renderGroup(child, depth + 1)) : []
        const sessionRows = group.expanded ? rows.map(node => renderSession(node, depth)) : []
        return h(React.Fragment, { key: group.key },
          h(WorkspaceRow, {
            group,
            depth,
            isRoot: root === group.workspaceId,
            currentDescendant: descendantCurrent.has(group.workspaceId),
            onToggle: () => setGroupExpanded(group.key, !group.expanded),
            onNewSession: (workspaceId) => { setGroupExpanded(group.key, true); startSession(workspaceId) },
            onAddSub: openSubPicker,
            onSetRoot: setRoot,
            onWorkspaceAction,
            t,
            resolveMenu,
            useWorkspaceAccess,
            showToast,
            reveal: revealId === group.workspaceId,
            onRevealed: clearReveal,
          }),
          childRows,
          sessionRows,
          group.expanded && hidden > 0 && h('button', {
            type: 'button', className: 'wtr-showMore', key: `${group.key}:more`,
            style: { '--wtr-indent': `${(depth + 1) * 12}px` },
            onClick: () => setMarks(prev => ({ ...prev, [group.key]: (prev[group.key] ?? SESSION_WATERMARK_BASE) + 5 })),
          }, t('group.showMore', { n: hidden })),
          group.expanded && hidden === 0 && mark > SESSION_WATERMARK_BASE && h('button', {
            type: 'button', className: 'wtr-showMore', key: `${group.key}:collapse`,
            style: { '--wtr-indent': `${(depth + 1) * 12}px` },
            onClick: () => setMarks(prev => ({ ...prev, [group.key]: SESSION_WATERMARK_BASE })),
          }, t('group.collapse')),
        )
      }

      const renderUngrouped = () => h(React.Fragment, null,
        h('div', {
          className: 'wtr-row wtr-ws',
          role: 'treeitem',
          'aria-expanded': expandedSet.has('ungrouped'),
          onClick: () => setGroupExpanded('ungrouped', !expandedSet.has('ungrouped')),
        },
        h('span', { className: 'wtr-slot wtr-folder' }, h(IconFolderCloseRegular, null)),
        h('span', { className: 'wtr-chevron' },
          h(IconTriangleRightFillRegular, { className: cx('wtr-arrow', expandedSet.has('ungrouped') && 'wtr-arrowOpen') })),
        h('span', { className: 'wtr-wsText' }, h('span', { className: 'wtr-title' }, t('group.ungrouped')))),
        expandedSet.has('ungrouped') && ungrouped.map(node => renderSession(node, 0)),
      )

      const scopeLabel = root === 'all' ? t('scope.all') : (rootWorkspace ? displayTitle(rootWorkspace) : root)

      const scopeItems = [
        { id: 'all', label: t('scope.all') },
        ...items.map(w => ({ id: w.workspaceId, label: displayTitle(w) })),
      ]

      const viewItems = [
        { id: 'hide', label: t('view.hideArchived'), icon: h(IconArchiveOutlineRegular, null) },
        { id: 'show', label: t('view.showArchived') },
        { id: 'only', label: t('view.onlyArchived') },
      ]

      const listBody = query.trim() !== ''
        ? h('div', { className: 'wtr-results' },
          results.length === 0 && h('div', { className: 'wtr-empty' }, t('empty.search')),
          results.map(result => {
            const id = sid(result.summary)
            const node = toNode(result.summary, statuses, pinnedSet, archivedSet)
            const title = node.title || t('session.untitled')
            const wsLabel = result.wsKey === undefined
              ? t('group.ungrouped')
              : displayTitle(items.find(w => w.workspaceId === result.wsKey) ?? { path: '' })
            const statusesFor = sessionStatuses(node, t)
            return h('div', {
              key: id,
              className: cx('wtr-searchItem', node.archived && 'wtr-archived', id === current && 'wtr-selected'),
              role: 'treeitem',
              'aria-selected': id === current,
              onClick: () => openSearchResult(result),
            },
            h('span', { className: 'wtr-searchHeading' },
              h('span', { className: 'wtr-slot' },
                !node.archived && statusesFor[0].state !== 'idle' && h(StatusDots, { statuses: statusesFor, t })),
              h('span', { className: 'wtr-searchTitle' }, title),
              node.archived && h('button', {
                type: 'button', className: 'wtr-iconBtn',
                'aria-label': t('action.unarchive', { name: title }),
                onClick: (e) => {
                  e.stopPropagation()
                  unarchiveSession(id).catch(err => showToast(errText(err)))
                },
              }, h(IconUnarchiveOutlineRegular, { size: 14 }))),
            h('span', { className: 'wtr-searchMeta' },
              h('span', { className: 'wtr-searchWs' }, wsLabel)))
          }))
        : h(React.Fragment, null,
          currentOutOfScope && h('div', { className: 'wtr-notice', role: 'status' },
            h('div', { className: 'wtr-noticeRow' },
              h(IconWarningOutlineRegular, { size: 14 }),
              h('span', { className: 'wtr-noticeText' },
                t('notice.outOfScope', { name: currentGroupLabel ?? '' }))),
            h('div', { className: 'wtr-noticeActions' },
              h('button', { type: 'button', className: 'wtr-btn', onClick: () => setRoot('all') }, t('notice.viewAll')),
              currentGroupKey !== undefined && h('button', {
                type: 'button', className: 'wtr-btn',
                onClick: () => setRoot(currentGroupKey),
              }, t('notice.toWorkspace', { name: currentGroupLabel ?? '' })))),
          rootGroups.length === 0 && ungrouped.length === 0 && h('div', { className: 'wtr-empty' },
            root === 'all' ? t('empty.all') : t('empty.root')),
          rootGroups.map(group => renderGroup(group, 0)),
          root === 'all' && ungrouped.length > 0 && renderUngrouped(),
        )

      const header = wide && h('div', { className: 'wtr-header', 'data-sidebar-workspace-header': '' },
        h(Menu, {
          open: scopeOpen,
          onClose: () => setScopeOpen(false),
          side: 'bottom',
          align: 'start',
          portal: true,
          dense: true,
          items: scopeItems,
          selectedIds: [root],
          onSelect: (id) => { setScopeOpen(false); setRoot(id) },
          anchor: h('button', {
            type: 'button', className: 'wtr-scope',
            'aria-label': t('scope.title'),
            'aria-expanded': scopeOpen,
            onClick: () => setScopeOpen(v => !v),
          },
          h(IconWorkspaceTreeOutlineRegular, { size: 14 }),
          h('span', { className: 'wtr-scopeLabel', title: rootWorkspace?.path }, scopeLabel),
          h(IconTriangleRightFillRegular, { size: 10, className: 'wtr-scopeCaret' })),
        }),
        h('div', { className: 'wtr-headerActions' },
          h(Tooltip, { label: t('search.placeholder'), side: 'bottom', delayMs: 500, portal: true },
            h('button', {
              type: 'button', className: 'wtr-iconBtn',
              'aria-label': t('search.placeholder'),
              onClick: () => { setSearchOpen(v => !v); if (!searchOpen) setQuery('') },
            }, h(IconSearchOutlineRegular, { size: 14 }))),
          h(Menu, {
            open: viewOpen,
            onClose: () => setViewOpen(false),
            side: 'bottom',
            align: 'end',
            portal: true,
            dense: true,
            items: viewItems,
            selectedIds: [{ default: 'hide', show: 'show', only: 'only' }[archivedFilter]],
            onSelect: (id) => { setViewOpen(false); setArchivedFilter({ hide: 'default', show: 'show', only: 'only' }[id]) },
            anchor: h(Tooltip, { label: t('view.label'), side: 'bottom', delayMs: 500, portal: true },
              h('button', {
                type: 'button', className: 'wtr-iconBtn',
                'aria-label': t('view.label'), 'aria-expanded': viewOpen,
                onClick: () => setViewOpen(v => !v),
              }, h(IconSlidersTwoOutlineRegular, { size: 14 }))),
          }),
          h(Tooltip, { label: t('add.label'), side: 'bottom', delayMs: 500, portal: true },
            h('button', {
              type: 'button', className: 'wtr-iconBtn',
              'aria-label': t('add.label'),
              onClick: () => { void addWorkspace() },
            }, h(IconProjectAddOutlineRegular, { size: 14 })))),
      )

      const searchRow = wide && searchOpen && h('div', { className: 'wtr-searchRow' },
        h('input', {
          className: 'wtr-searchInput', type: 'text', value: query,
          placeholder: t('search.placeholder'),
          autoFocus: true,
          onChange: e => setQuery(e.target.value),
          onKeyDown: (e) => { if (e.key === 'Escape') { setQuery(''); setSearchOpen(false) } },
        }),
        h('button', {
          type: 'button', className: cx('wtr-chip', searchAll && 'wtr-chipOn'),
          'aria-pressed': searchAll,
          onClick: () => setSearchAll(v => !v),
        }, searchAll ? t('search.all') : t('search.inScope')),
        h('button', {
          type: 'button', className: 'wtr-iconBtn', 'aria-label': t('dialog.cancel'),
          onClick: () => { setQuery(''); setSearchOpen(false) },
        }, h(IconCloseFillRegular, { size: 12 })),
      )

      const rail = !wide && h('div', { className: 'wtr-rail' },
        h(Tooltip, { label: scopeLabel, side: 'right', delayMs: 500, portal: true },
          h('button', {
            type: 'button', className: 'wtr-railBtn',
            'aria-label': t('scope.title'),
            onClick: () => { expandSidebar(); setScopeOpen(true) },
          }, h(IconWorkspaceTreeOutlineRegular, { size: 18 }))),
        h(Tooltip, { label: t('search.placeholder'), side: 'right', delayMs: 500, portal: true },
          h('button', {
            type: 'button', className: 'wtr-railBtn',
            'aria-label': t('search.placeholder'),
            onClick: () => { expandSidebar(); setSearchOpen(true) },
          }, h(IconSearchOutlineRegular, { size: 18 }))),
      )

      return h(WtrBoundary, null, h('div', { className: 'wtr-root' },
        h('style', null, CSS),
        header,
        searchRow,
        rail,
        h('div', {
          className: 'wtr-listArea',
          'data-sidebar-list-area': '',
          role: 'tree',
          ref: scroller !== null && scroller.bindScrollerRef !== undefined ? scroller.bindScrollerRef : undefined,
        }, listBody),
        toast !== null && h('div', { className: 'wtr-toast', role: 'status' }, toast.text),
        subPicker !== null && parentWorkspace !== undefined && h(SubWorkspacePicker, {
          parent: parentWorkspace,
          workspaces: items,
          t,
          listDirectory,
          pickDirectory,
          createWorkspace,
          startSession: (workspaceId) => { startSession(workspaceId) },
          onClose: () => setSubPicker(null),
          onCreated: handleCreated,
        }),
        wsAction?.action === 'rename' && h(RenameWorkspaceDialog, {
          action: wsAction, t, renameWorkspace,
          onClose: () => setWsAction(null),
          onDone: () => setWsAction(null),
        }),
        wsAction?.action === 'delete' && h(DeleteWorkspaceDialog, {
          action: wsAction, t, deleteWorkspace,
          onClose: () => setWsAction(null),
          onDone: handleDeleted,
        }),
      ))
    }

    // ---------- styles ----------

    const CSS = `
.wtr-root { display:flex; flex-direction:column; min-height:0; height:100%; position:relative; }
.wtr-header { display:flex; align-items:center; gap:4px; height:36px; padding:0 8px; flex:none; }
.wtr-scope { display:inline-flex; align-items:center; gap:6px; height:28px; min-width:0; padding:0 6px; border:none; border-radius:var(--dsw-radius-sm); background:transparent; color:var(--dsw-alias-label-primary); cursor:pointer; }
.wtr-scope:hover { background:var(--dsw-alias-interactive-bg-hover); }
.wtr-scopeLabel { max-width:160px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; line-height:20px; }
.wtr-scopeCaret { transform:rotate(90deg); flex:none; color:var(--dsw-alias-label-tertiary); }
.wtr-headerActions { margin-inline-start:auto; display:flex; align-items:center; gap:2px; }
.wtr-iconBtn { width:24px; height:24px; display:inline-flex; align-items:center; justify-content:center; flex:none; border:none; border-radius:var(--dsw-radius-sm); background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; padding:0; font-size:13px; line-height:1; }
.wtr-iconBtn:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.wtr-more { letter-spacing:0.5px; font-weight:600; }
.wtr-searchRow { display:flex; align-items:center; gap:6px; padding:0 8px 6px; flex:none; }
.wtr-searchInput { flex:1; min-width:0; height:28px; padding:0 8px; font-size:14px; border:1px solid var(--dsw-alias-border-l4); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-button-elevated-fill); color:var(--dsw-alias-label-primary); outline:none; }
.wtr-chip { flex:none; height:24px; padding:0 8px; font-size:12px; border:1px solid var(--dsw-alias-border-l4); border-radius:var(--dsw-radius-sm); background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; }
.wtr-chipOn { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.wtr-listArea { flex:1; min-height:0; overflow-y:auto; padding:2px 2px 10px; }
.wtr-row { display:flex; align-items:center; gap:var(--dsh-sidebar-label-gap); height:32px; border-radius:var(--dsw-radius-md); border-inline:var(--dsh-sidebar-paint-inset) solid transparent; background-clip:padding-box; box-sizing:border-box; padding:0 8px; padding-inline-start:calc(var(--dsh-sidebar-row-padding) - var(--dsh-sidebar-paint-inset) + var(--wtr-indent, 0px)); cursor:pointer; -webkit-user-select:none; user-select:none; color:var(--dsw-alias-label-primary); }
@media (hover:hover) { .wtr-row:hover { background-color:var(--dsw-alias-interactive-bg-hover); } }
.wtr-row:focus-visible { outline:1px solid var(--dsw-alias-state-business-primary); outline-offset:-1px; }
.wtr-row.wtr-selected { background-color:var(--dsw-alias-interactive-bg-hover); }
.wtr-slot { flex:none; width:16px; height:20px; display:inline-flex; align-items:center; justify-content:center; color:var(--dsw-alias-label-tertiary); }
.wtr-folderActive { color:var(--dsw-alias-state-business-primary); }
.wtr-chevron { display:none; flex:none; width:16px; height:20px; align-items:center; justify-content:center; color:var(--dsw-alias-label-tertiary); }
@media (hover:hover) { .wtr-row:hover .wtr-chevron { display:inline-flex; } .wtr-row:hover .wtr-folder { display:none; } }
.wtr-arrow { transition:transform 150ms var(--ds-ease-in-out); }
.wtr-arrowOpen { transform:rotate(90deg); }
.wtr-wsText { flex:1; min-width:0; display:flex; flex-direction:column; }
.wtr-title { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; line-height:20px; }
.wtr-session .wtr-title { flex:1; margin:0 12px 0 0; }
.wtr-session { gap:0; position:relative; }
/* Status dot for a Session row: an out-of-flow gutter marker just left of the
   title so the title always starts at the directory-icon column. */
.wtr-dot { position:absolute; top:50%; transform:translateY(-50%); inset-inline-start:calc(var(--dsh-sidebar-row-padding) - var(--dsh-sidebar-paint-inset) + var(--wtr-indent, 0px) - 15px); width:12px; height:20px; display:inline-flex; align-items:center; justify-content:center; pointer-events:none; }
.wtr-resting { flex:none; display:inline-flex; align-items:center; gap:6px; color:var(--dsw-alias-label-tertiary); }
.wtr-time { flex:none; font-size:10px; line-height:16px; color:var(--dsw-alias-label-tertiary); margin-inline-end:-1px; }
.wtr-pin { display:inline-flex; flex:none; width:16px; height:20px; align-items:center; justify-content:center; margin-inline-start:6px; color:var(--dsw-alias-label-caption); }
.wtr-rowActions { flex:none; display:inline-flex; align-items:center; gap:12px; visibility:hidden; }
.wtr-session .wtr-rowActions { margin-inline-start:1px; }
@media (hover:none) { .wtr-rowActions { visibility:visible; } }
@media (hover:hover) {
  .wtr-row:hover .wtr-rowActions, .wtr-row.wtr-menuOpen .wtr-rowActions, .wtr-row:focus-within .wtr-rowActions { visibility:visible; }
  .wtr-row:hover .wtr-resting, .wtr-row.wtr-menuOpen .wtr-resting, .wtr-row:focus-within .wtr-resting { display:none; }
}
.wtr-quick { display:contents; }
.wtr-splitArrow { transform:rotate(90deg); }
.wtr-session.wtr-archived .wtr-title { color:var(--dsw-alias-label-caption); }
.wtr-searchItem { display:flex; flex-direction:column; align-items:stretch; min-height:48px; border:none; border-radius:var(--dsw-radius-lg); padding:4px calc(var(--dsh-sidebar-row-padding) - var(--dsh-sidebar-paint-inset)); border-inline:var(--dsh-sidebar-paint-inset) solid transparent; background:transparent; background-clip:padding-box; cursor:pointer; text-align:start; color:var(--dsw-alias-label-primary); }
@media (hover:hover) { .wtr-searchItem:hover { background-color:var(--dsw-alias-interactive-bg-hover); } }
.wtr-searchItem.wtr-selected { background-color:var(--dsw-alias-interactive-bg-hover); }
.wtr-searchItem.wtr-archived .wtr-searchTitle, .wtr-searchItem.wtr-archived .wtr-searchWs { color:var(--dsw-alias-label-caption); }
.wtr-searchHeading { display:flex; align-items:center; min-width:0; }
.wtr-searchTitle { flex:0 1 auto; min-width:0; margin:0 var(--dsh-sidebar-label-gap); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:14px; line-height:20px; }
.wtr-searchHeading .wtr-iconBtn { margin-inline-start:auto; }
.wtr-searchMeta { display:flex; align-items:center; gap:6px; min-width:0; margin-inline-start:calc(16px + var(--dsh-sidebar-label-gap)); }
.wtr-searchWs { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12px; line-height:17px; color:var(--dsw-alias-label-tertiary); }
.wtr-showMore { display:block; width:100%; height:28px; padding:0 8px; padding-inline-start:calc(var(--dsh-sidebar-row-padding) - var(--dsh-sidebar-paint-inset) + var(--wtr-indent, 0px)); border:none; background:transparent; color:var(--dsw-alias-label-secondary); font-size:12px; text-align:start; cursor:pointer; border-radius:var(--dsw-radius-sm); }
.wtr-showMore:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.wtr-notice { display:flex; flex-direction:column; gap:6px; margin:4px 8px; padding:8px; border-radius:var(--dsw-radius-md); background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-secondary); font-size:12px; line-height:18px; }
.wtr-noticeRow { display:flex; align-items:flex-start; gap:6px; }
.wtr-noticeRow > svg { flex:none; margin-top:2px; }
.wtr-noticeText { flex:1; min-width:0; overflow-wrap:anywhere; }
.wtr-noticeActions { display:flex; flex-wrap:wrap; gap:6px; padding-inline-start:20px; }
.wtr-empty { padding:24px 8px; text-align:center; color:var(--dsw-alias-label-tertiary); font-size:13px; }
.wtr-toast { position:absolute; inset-inline:8px; bottom:8px; padding:8px 10px; border-radius:var(--dsw-radius-md); background:var(--dsw-specific-sidebar-fill); box-shadow:0 2px 8px rgba(0,0,0,0.2); color:var(--dsw-alias-label-primary); font-size:13px; z-index:30; }
.wtr-rail { display:flex; flex-direction:column; align-items:center; gap:8px; padding-top:10px; flex:none; }
.wtr-railBtn { width:36px; height:36px; display:inline-flex; align-items:center; justify-content:center; border:none; border-radius:var(--dsw-radius-md); background:transparent; color:var(--dsw-alias-label-secondary); cursor:pointer; }
.wtr-railBtn:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.wtr-btn { display:inline-flex; align-items:center; gap:6px; height:28px; padding:0 10px; border:1px solid var(--dsw-alias-border-l4); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-button-elevated-fill); color:var(--dsw-alias-label-primary); font-size:13px; white-space:nowrap; cursor:pointer; }
.wtr-btn:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); }
.wtr-btn:disabled { opacity:0.5; cursor:default; }
.wtr-btnPrimary { border-color:transparent; background:var(--dsw-alias-state-business-primary); color:var(--dsw-alias-button-primary-text, #ffffff); }
.wtr-btnDanger { border-color:transparent; background:var(--dsw-alias-state-business-primary); color:var(--dsw-alias-button-primary-text, #ffffff); }
.wtr-modalFooter { display:flex; align-items:center; gap:8px; }
.wtr-mode { flex:1; display:inline-flex; align-items:center; gap:6px; font-size:13px; color:var(--dsw-alias-label-secondary); cursor:pointer; }
.wtr-pickerBody { display:flex; flex-direction:column; gap:8px; min-width:360px; max-width:480px; }
.wtr-pickerPath { display:flex; align-items:center; gap:8px; }
.wtr-pickerPathText { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12px; color:var(--dsw-alias-label-tertiary); }
.wtr-dirList { max-height:240px; overflow-y:auto; border:1px solid var(--dsw-alias-border-l4); border-radius:var(--dsw-radius-md); padding:4px; display:flex; flex-direction:column; }
.wtr-dirRow { display:flex; align-items:center; gap:8px; height:30px; padding:0 8px; border:none; border-radius:var(--dsw-radius-sm); background:transparent; color:var(--dsw-alias-label-primary); font-size:13px; cursor:pointer; text-align:start; }
.wtr-dirRow:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); }
.wtr-pickerEmpty { padding:12px 4px; color:var(--dsw-alias-label-tertiary); font-size:13px; }
.wtr-pickerSelect { display:flex; justify-content:flex-end; }
.wtr-pickerError, .wtr-pickerRegistered { display:flex; align-items:center; gap:6px; padding:6px 8px; border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-secondary); font-size:13px; }
.wtr-pickerRegistered { justify-content:space-between; }
.wtr-input { width:100%; box-sizing:border-box; height:30px; padding:0 8px; font-size:14px; border:1px solid var(--dsw-alias-border-l4); border-radius:var(--dsw-radius-sm); background:var(--dsw-alias-button-elevated-fill); color:var(--dsw-alias-label-primary); outline:none; }
.wtr-visuallyHidden { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
`

    // ---------- registration ----------

    function createInjected(ctx) {
      const uiWorkspace = ctx.get('uiWorkspace')
      const workspaces = ctx.get('workspaces')
      return () => ({
        startSession: (workspaceId, options) => { uiWorkspace.startSession(workspaceId, options) },
        openSession: (sessionId) => { uiWorkspace.openSession(sessionId) },
        archiveSession: (sessionId) => uiWorkspace.archiveSession(sessionId),
        unarchiveSession: (sessionId) => uiWorkspace.unarchiveSession(sessionId),
        pinSession: (sessionId) => workspaces.pinSession(sessionId),
        unpinSession: (sessionId) => workspaces.unpinSession(sessionId),
        createWorkspace: input => workspaces.create(input),
        renameWorkspace: (workspaceId, title) => workspaces.rename(workspaceId, title),
        deleteWorkspace: workspaceId => workspaces.delete(workspaceId),
        listDirectory: (path, signal) => uiWorkspace.listDirectory(path, signal),
        pickDirectory: () => uiWorkspace.pickDirectory(),
        resolveMenu: target => ctx.contextMenus.resolve(target),
        hooks: {
          contextMenuOpener: ctx.contextMenus.opener,
        },
      })
    }

    return {
      inject: ['slots', 'locale', 'contextMenus', 'uiWorkspace', 'workspaces', 'uiSession.sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'workspace-tree-root: dictionaries')
        ctx.slots.inject('sidebar.workspaces', () => ctx.slots.register(
          {
            name: 'sidebar.workspaces',
            priority: -1,
            inject: createInjected(ctx),
            locale: NS,
          },
          RootScopedBrowser,
        ))
      },
    }
  },
})
