import { useEffect } from 'react'
import { bridge } from '../bridge/bridge'
import { startAttentionNotifier } from '../features/agents/attentionNotifier'
import { startAppearanceProjects } from '../features/appearance/appearanceActions'
import { startBrowserLayer } from '../features/browser/browserLayer'
import { startTabPreviews } from '../features/preview/previewActions'
import { startExternalDrops } from '../features/terminal/externalDrop'
import { startTextAutosave } from '../features/terminal/textPersistence'
import { isDetachedWindow } from '../features/windows/windowRole'
import { subscribeToHost } from './hostSubscriptions'
import { preloadViews } from './lazyViews'

let readySent = false

export const useHostConnection = (): void => {
  useEffect(() => {
    let stopAutosave: (() => void) | undefined
    let disposed = false
    const stops = [
      startAttentionNotifier(),
      startExternalDrops(),
      startTabPreviews(),
      startBrowserLayer(),
      isDetachedWindow() ? () => {} : startAppearanceProjects(),
      preloadViews(),
      ...subscribeToHost({
        restart: (intervalSeconds) => {
          stopAutosave?.()
          stopAutosave = startTextAutosave(intervalSeconds)
        },
        isDisposed: () => disposed,
      }),
    ]
    if (bridge.available && !readySent) {
      readySent = true
      bridge.send({ type: 'app.ready' })
    }
    return () => {
      disposed = true
      stopAutosave?.()
      stops.forEach((stop) => stop())
    }
  }, [])
}
