import { useEffect } from 'react'
import { bridge } from '../bridge/bridge'
import { disposeMissingBrowsers } from '../features/browser/browserLayer'
import { clearSeenCommandNotices } from '../features/terminal/commandNotices'
import { usePaneStore } from '../features/terminal/paneStore'
import { terminalRegistry } from '../features/terminal/terminalRegistry'
import { forgetRemovedText } from '../features/terminal/textPersistence'
import { isTransferring } from '../features/windows/windowTransfer'
import { isDetachedWindow } from '../features/windows/windowRole'
import { allPanes } from '../model/session'
import { useHostStore } from '../stores/hostStore'
import { useSessionStore } from '../stores/sessionStore'

const SAVE_DEBOUNCE_MS = 500

const samePaneIds = (known: ReadonlySet<string>, paneIds: string[]): boolean => paneIds.length === known.size && paneIds.every((paneId) => known.has(paneId))

const forgetMissingPanes = (livePaneIds: Set<string>): boolean => {
  const textRemoved = terminalRegistry.disposeMissing(livePaneIds)
  disposeMissingBrowsers(livePaneIds)
  useHostStore.getState().forgetContexts(livePaneIds)
  usePaneStore.getState().forgetPanes(livePaneIds)
  return textRemoved
}

export const useSessionSave = (): void => {
  useEffect(() => {
    const detached = isDetachedWindow()
    let timer: ReturnType<typeof setTimeout> | undefined
    let textToForget = false
    let pendingSave: (() => void) | undefined
    let livePaneIds = new Set<string>()
    const unsubscribe = useSessionStore.subscribe((state, previous) => {
      if (!state.session || state.session === previous.session) {
        return
      }
      if (state.session.workspaces !== previous.session?.workspaces || state.session.active !== previous.session.active) {
        const paneIds = allPanes(state.session).map((pane) => pane.id)
        if (!samePaneIds(livePaneIds, paneIds)) {
          livePaneIds = new Set(paneIds)
          textToForget = forgetMissingPanes(livePaneIds) || textToForget
        }
        clearSeenCommandNotices(livePaneIds)
      }
      clearTimeout(timer)
      if (detached) {
        if (state.session.workspaces.length === 0 && !isTransferring()) {
          bridge.send({ type: 'window.empty' })
        }
        return
      }
      const session = state.session
      pendingSave = () => {
        pendingSave = undefined
        bridge.send({ type: 'session.save', session })
        if (textToForget) {
          textToForget = false
          forgetRemovedText()
        }
      }
      timer = setTimeout(pendingSave, SAVE_DEBOUNCE_MS)
    })
    return () => {
      clearTimeout(timer)
      pendingSave?.()
      unsubscribe()
    }
  }, [])
}
