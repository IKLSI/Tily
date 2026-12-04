import { Command } from '../keyboard/commands'
import { useShortcutTip } from '../keyboard/shortcutLabels'

interface PaneHeaderTips {
  splitSideBySide: string
  splitTopBottom: string
  reduce: string
  close: string
}

export const usePaneHeaderTips = (): PaneHeaderTips => ({
  splitSideBySide: useShortcutTip('Split côte à côte', Command.SplitSideBySide),
  splitTopBottom: useShortcutTip('Split haut / bas', Command.SplitTopBottom),
  reduce: useShortcutTip('Réduire le pane', Command.TogglePaneZoom),
  close: useShortcutTip('Fermer le pane', Command.ClosePane),
})
