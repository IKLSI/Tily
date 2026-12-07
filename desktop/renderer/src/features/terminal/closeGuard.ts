import { bridge } from '../../bridge/bridge'
import type { PaneActivity } from '../../bridge/messages'
import { paneLocation, type Session, findHolderOfPane } from '../../model/session'
import { useSessionStore } from '../../stores/sessionStore'
import { useUiStore, type PaneActivityView } from '../../stores/uiStore'
import { queryActivityOrTimeout } from './paneActivity'
import { closeApplication } from './textPersistence'

const APPLICATION_TITLE = 'Quitter Tily ?'

let confirmed: (() => void) | null = null
let onCancel: (() => void) | null = null

const describePane = (session: Session | null, paneId: string): string => {
  const holder = session ? findHolderOfPane(session, paneId) : undefined
  return holder ? paneLocation(holder.workspace.name, holder.tab.name, holder.pane.path) : paneId
}

const toView = (activity: PaneActivity): PaneActivityView => ({ ...activity, label: describePane(useSessionStore.getState().session, activity.paneId) })

const unknownActivity = (paneId: string): PaneActivity => ({ paneId, processes: [] })

const showCloseConfirmation = (title: string, activity: PaneActivity[], proceed: () => void, confirmLabel?: string, cancelled?: () => void): void => {
  const replaced = onCancel
  confirmed = proceed
  onCancel = cancelled ?? null
  useUiStore.getState().showCloseConfirmation({ title, panes: activity.map(toView), confirmLabel })
  replaced?.()
}

const confirmIfActive = async (title: string, paneIds: string[], proceed: () => void, confirmLabel?: string, cancelled?: () => void): Promise<void> => {
  const requested = new Set(paneIds)
  const answer = await queryActivityOrTimeout(paneIds)
  const relevant = answer === null ? paneIds.map(unknownActivity) : answer.filter((activity) => requested.has(activity.paneId))
  if (relevant.length === 0) {
    proceed()
    return
  }
  showCloseConfirmation(title, relevant, proceed, confirmLabel, cancelled)
}

export const requestClose = (title: string, paneIds: string[], proceed: () => void, confirmLabel?: string, cancelled?: () => void): void => {
  if (paneIds.length === 0 || !bridge.available) {
    proceed()
    return
  }
  void confirmIfActive(title, paneIds, proceed, confirmLabel, cancelled)
}

export const receiveApplicationClosing = (activity: PaneActivity[]): void => {
  if (activity.length === 0) {
    closeApplication()
    return
  }
  bridge.send({ type: 'window.closeCancel' })
  showCloseConfirmation(APPLICATION_TITLE, activity, closeApplication)
}

export const confirmClose = (): void => {
  const proceed = confirmed
  confirmed = null
  onCancel = null
  useUiStore.getState().hideCloseConfirmation()
  proceed?.()
}

export const cancelClose = (): void => {
  const cancelled = onCancel
  confirmed = null
  onCancel = null
  useUiStore.getState().hideCloseConfirmation()
  cancelled?.()
}
