import { memo, type ReactNode } from 'react'
import { waitingPanes } from '../features/agents/agentSummary'
import { useAgentStore } from '../features/agents/agentStore'
import { Icon } from '../components/Icon'
import { IconName } from '../components/iconName'
import { useFullscreen } from '../components/useFullscreen'
import { LeaderHints } from '../features/keyboard/components/LeaderHints'
import { Command } from '../features/keyboard/commands'
import { runCommand } from '../features/keyboard/shortcuts'
import { useShortcutTip } from '../features/keyboard/shortcutLabels'
import { UpdateButton } from '../features/updates/components/UpdateButton'
import { useSessionStore } from '../stores/sessionStore'
import { useUiStore } from '../stores/uiStore'

interface HeaderProps {
  sidebarCollapsed: boolean
  leaderActive: boolean
  onToggleSidebar: () => void
  onOpenSettings: () => void
  strip?: ReactNode
}

const ACTION_BUTTON = 'flex h-[28px] cursor-pointer items-center rounded-tily-sm px-2 text-tily-muted [-webkit-app-region:no-drag] hover:bg-tily-green-hover hover:text-tily-ink'

export const Header = memo(function Header({ sidebarCollapsed, leaderActive, onToggleSidebar, onOpenSettings, strip }: HeaderProps) {
  const sidebarTip = useShortcutTip('Afficher les workspaces', Command.ToggleSidebar)
  const fullscreen = useFullscreen()
  const settingsTip = useShortcutTip('Paramètres', Command.Settings)
  const paletteTip = useShortcutTip('Palette de commandes', Command.Palette)
  const waitingTip = useShortcutTip('Rejoindre l’agent en attente suivant', Command.JoinWaitingAgent)
  const agents = useAgentStore((state) => state.agents)
  const waitingCount = useSessionStore((state) => (state.session ? waitingPanes(state.session, agents).length : 0))
  const handleOpenPalette = () => useUiStore.getState().openPalette()
  const handleJoinWaiting = () => runCommand(Command.JoinWaitingAgent)
  return (
    <header className={`relative flex h-[44px] shrink-0 items-center gap-3 border-b border-tily-line-soft bg-tily-panel pr-3 text-tily-ink [-webkit-app-region:drag] ${fullscreen ? 'pl-3' : 'pl-[84px]'}`}>
      {sidebarCollapsed && (
        <button
          type="button"
          aria-label="Afficher les workspaces"
          className="flex h-[28px] cursor-pointer items-center rounded-tily-sm px-2 text-tily-muted [-webkit-app-region:no-drag] hover:bg-tily-green-hover hover:text-tily-ink"
          data-tip={sidebarTip}
          onClick={onToggleSidebar}
        >
          <Icon name={IconName.Sidebar} size={14} />
        </button>
      )}
      {sidebarCollapsed && strip}
      {leaderActive && <LeaderHints />}
      <div className="ml-auto flex shrink-0 items-center gap-2 [-webkit-app-region:no-drag]">
        <UpdateButton />
        <button type="button" aria-label="Ouvrir la palette" className={ACTION_BUTTON} data-tip={paletteTip} onClick={handleOpenPalette}>
          <Icon name={IconName.Palette} size={14} />
        </button>
        <button type="button" aria-label="Rejoindre l’agent en attente suivant" aria-disabled={waitingCount === 0} className={`${ACTION_BUTTON} relative aria-disabled:cursor-default aria-disabled:opacity-50 aria-disabled:hover:bg-transparent`} data-tip={waitingTip} onClick={handleJoinWaiting}>
          <Icon name={IconName.Agent} size={14} />
          {waitingCount > 0 && <span className="absolute -top-[3px] -right-[3px] flex h-[14px] min-w-[14px] items-center justify-center rounded-full bg-tily-green px-[3px] text-[9px] leading-none font-semibold text-white">{waitingCount}</span>}
        </button>
        <button
          type="button"
          aria-label="Paramètres"
          className={ACTION_BUTTON}
          data-tip={settingsTip}
          onClick={onOpenSettings}
        >
          <Icon name={IconName.Settings} size={14} />
        </button>
      </div>
    </header>
  )
})
