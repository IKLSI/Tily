import { currentTab } from '../../stores/sessionSelectors'
import { useEffect } from 'react'
import { panesOf, type Tab } from '../../model/session'
import { useSessionStore } from '../../stores/sessionStore'
import { useUiStore } from '../../stores/uiStore'

const MIN_PANES_TO_ZOOM = 2

export const zoomedPaneOf = (tab: Tab, zoomedPaneId: string | null) =>
  zoomedPaneId === tab.active && panesOf(tab.tree).length >= MIN_PANES_TO_ZOOM ? panesOf(tab.tree).find((pane) => pane.id === zoomedPaneId) : undefined

export const endPaneZoom = (): void => {
  useUiStore.getState().clearPaneZoom()
}

export const useEndZoomWhenPaneChanges = (zoomedPaneId: string | null, tab: Tab | undefined): void => {
  const activePaneId = tab?.active
  const zoomedInTab = Boolean(tab && zoomedPaneId && panesOf(tab.tree).some((pane) => pane.id === zoomedPaneId))
  useEffect(() => {
    if (zoomedPaneId !== null && zoomedPaneId !== activePaneId) {
      endPaneZoom()
    }
  }, [zoomedPaneId, activePaneId, zoomedInTab])
}

export const togglePaneZoom = (paneId?: string): void => {
  const tab = currentTab()
  if (!tab) {
    return
  }
  if (panesOf(tab.tree).length < MIN_PANES_TO_ZOOM) {
    return
  }
  const target = paneId ?? tab.active
  useSessionStore.getState().selectPane(target)
  useUiStore.getState().togglePaneZoom(target)
}
