import { useEffect } from 'react'
import { bridge } from '../../bridge/bridge'
import { usePageVisible } from './usePageVisible'

export const useActivityWatch = (): void => {
  const pageVisible = usePageVisible()

  useEffect(() => {
    if (!pageVisible) {
      return
    }
    bridge.send({ type: 'activity.watch', active: true })
    return () => bridge.send({ type: 'activity.watch', active: false })
  }, [pageVisible])
}
