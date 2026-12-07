import { Fragment, memo, useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useWorkspacesAgents } from '../../agents/useAgentSummary'
import { AgentStateIcon } from '../../agents/components/AgentStateIcon'
import { CommandNoticeIcon } from '../../terminal/components/CommandNoticeIcon'
import { useCommandStore } from '../../terminal/commandStore'
import { workspaceCommandNotice, workspacesCommandNotice } from '../../terminal/commandNotices'
import { workspaceCountLabel, type Session, type Workspace, type WorkspaceGroup } from '../../../model/session'
import { workspaceBlocks } from '../../../model/workspaceGroups'
import { InlineNameEditor } from '../../../components/InlineNameEditor'
import { FloatingMenu } from '../../../components/FloatingMenu'
import type { ActionMenuItem } from '../../../components/ActionMenu'
import { useSessionStore } from '../../../stores/sessionStore'
import { RenameOrigin, useUiStore } from '../../../stores/uiStore'
import { highlightStyle } from '../../../components/highlightStyle'
import { useWorkspaceHighlight } from './useWorkspaceHighlight'

interface HeaderWorkspaceStripProps {
  session: Session
  onCommitRename: (name: string) => void
  onCancelRename: () => void
}

const STRIP_BUTTON = 'flex h-[28px] max-w-[220px] shrink-0 cursor-pointer items-center gap-1.5 rounded-tily-sm px-[10px] text-tily-sm [-webkit-app-region:no-drag]'
const RULE = 'mx-1 h-[16px] w-px shrink-0 bg-tily-line'

interface WorkspaceStripButtonProps {
  workspace: Workspace
  selected: boolean
  renaming: boolean
  onCommitRename: (name: string) => void
  onCancelRename: () => void
}

const WorkspaceStripButton = memo(function WorkspaceStripButton({ workspace, selected, renaming, onCommitRename, onCancelRename }: WorkspaceStripButtonProps) {
  const highlight = useWorkspaceHighlight(workspace)
  const single = useMemo(() => [workspace], [workspace])
  const summary = useWorkspacesAgents(single)
  const commandNotice = useCommandStore((state) => workspaceCommandNotice(workspace, state.notices))
  const handleClick = () => useSessionStore.getState().selectWorkspace(workspace.id)
  const handleRename = () => useUiStore.getState().startRenamingWorkspace(workspace.id, RenameOrigin.Strip)

  if (renaming) {
    return <InlineNameEditor value={workspace.name} label="Nom du workspace" className="h-[22px] w-[140px] shrink-0 font-semibold" onCommit={onCommitRename} onCancel={onCancelRename} />
  }
  return (
    <button
      type="button"
      data-strip-active={selected ? '' : undefined}
      aria-current={selected}
      data-tip={workspace.name}
      className={`${STRIP_BUTTON} ${selected ? 'bg-tily-green-soft font-medium text-tily-ink ring-1 ring-tily-green/30 ring-inset' : 'text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink'}`}
      style={highlightStyle(highlight)}
      onClick={handleClick}
      onDoubleClick={handleRename}
      onKeyDown={(event) => {
        if (event.key === 'F2') {
          event.preventDefault()
          handleRename()
        }
      }}
    >
      {summary ? <AgentStateIcon state={summary.state} tip={summary.tip} /> : commandNotice ? <CommandNoticeIcon notice={commandNotice} /> : null}
      <span className="truncate">{workspace.name}</span>
    </button>
  )
})

interface CollapsedGroupButtonProps {
  group: WorkspaceGroup
  members: Workspace[]
}

const CollapsedGroupButton = memo(function CollapsedGroupButton({ group, members }: CollapsedGroupButtonProps) {
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null)
  const summary = useWorkspacesAgents(members)
  const commandNotice = useCommandStore((state) => workspacesCommandNotice(members, state.notices))
  const handleOpen = (event: MouseEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    setAnchor({ x: rect.left, y: rect.bottom })
  }
  const handleClose = () => setAnchor(null)
  const items: ActionMenuItem[] = members.map((workspace) => ({
    id: workspace.id,
    label: workspace.name,
    run: () => {
      handleClose()
      useSessionStore.getState().selectWorkspace(workspace.id)
    },
  }))

  return (
    <>
      <button type="button" aria-haspopup="menu" data-tip={`${group.name} · ${workspaceCountLabel(members.length)}`} className={`${STRIP_BUTTON} text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink`} onClick={handleOpen}>
        <span className="truncate text-tily-xs font-semibold tracking-[0.08em] uppercase" style={group.color ? { color: group.color } : undefined}>
          {group.name}
        </span>
        {summary && <AgentStateIcon state={summary.state} tip={summary.tip} />}
        {commandNotice && <CommandNoticeIcon notice={commandNotice} />}
        <span className="text-tily-xs tabular-nums">{members.length}</span>
      </button>
      {anchor && <FloatingMenu x={anchor.x} y={anchor.y} label={`Workspaces du groupe ${group.name}`} items={items} onClose={handleClose} />}
    </>
  )
})

export function HeaderWorkspaceStrip({ session, onCommitRename, onCancelRename }: HeaderWorkspaceStripProps) {
  const renamingWorkspaceId = useUiStore((state) => state.renamingWorkspaceId)
  const renameOrigin = useUiStore((state) => state.renameOrigin)
  const stripRef = useRef<HTMLDivElement>(null)
  const blocks = useMemo(() => workspaceBlocks(session), [session])

  useEffect(() => {
    stripRef.current?.querySelector('[data-strip-active]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [session.active])

  const renderWorkspace = (workspace: Workspace) => (
    <WorkspaceStripButton
      key={workspace.id}
      workspace={workspace}
      selected={workspace.id === session.active}
      renaming={renameOrigin === RenameOrigin.Strip && workspace.id === renamingWorkspaceId}
      onCommitRename={onCommitRename}
      onCancelRename={onCancelRename}
    />
  )

  return (
    <div ref={stripRef} className="flex min-w-0 flex-1 items-center gap-[2px] overflow-x-auto [-webkit-app-region:no-drag] [scrollbar-width:none]">
      {blocks.map((block, index) => {
        const group = block.group
        const key = group?.id ?? block.workspaces[0]?.id
        const previous = blocks[index - 1]
        const rule = index > 0 && (group || previous?.group) ? <span aria-hidden="true" className={RULE} /> : null
        if (!group) {
          return (
            <Fragment key={key}>
              {rule}
              {block.workspaces.map(renderWorkspace)}
            </Fragment>
          )
        }
        if (group.collapsed) {
          return (
            <Fragment key={key}>
              {rule}
              <CollapsedGroupButton group={group} members={block.workspaces} />
            </Fragment>
          )
        }
        return (
          <Fragment key={key}>
            {rule}
            <span className="shrink-0 px-1 text-tily-xs font-semibold tracking-[0.08em] text-tily-muted uppercase" style={group.color ? { color: group.color } : undefined}>
              {group.name}
            </span>
            {block.workspaces.map(renderWorkspace)}
          </Fragment>
        )
      })}
    </div>
  )
}
