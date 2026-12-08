import { bridge } from '../../bridge/bridge'
import { UpdateStatus, type ReleaseHistoryEntry, type UpdateInfo } from '../../bridge/updateMessages'
import { allPanes } from '../../model/session'
import { useSessionStore } from '../../stores/sessionStore'
import { useUiStore } from '../../stores/uiStore'
import { useUpdateStore } from './updateStore'
import { requestClose } from '../terminal/closeGuard'
import { focusActivePane } from '../explorer/fileExplorerActions'
import { closeApplication } from '../terminal/textPersistence'

const MEBIBYTE = 1024 * 1024

let installRequested = false

const sizeFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
const timeFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' })

export const formatMebibytes = (bytes: number): string => `${sizeFormat.format(bytes / MEBIBYTE)} Mo`

export const formatDate = (iso: string): string => dateFormat.format(new Date(iso))

export const formatTime = (iso: string): string => timeFormat.format(new Date(iso))

export const downloadPercent = (info: UpdateInfo): number => (info.total > 0 ? Math.min(100, Math.floor((info.received / info.total) * 100)) : 0)

export const checkForUpdates = (): void => {
  bridge.send({ type: 'update.check' })
}

const restartToInstall = (version: string): void => {
  installRequested = false
  const { session } = useSessionStore.getState()
  const paneIds = session ? allPanes(session).map((pane) => pane.id) : []
  requestClose(`Installer Tily ${version} et redémarrer ?`, paneIds, () => bridge.send({ type: 'update.apply' }), 'Arrêter et installer')
}

export const installUpdate = (): void => {
  const { info } = useUpdateStore.getState()
  if (!info?.release) {
    return
  }
  if (info.status === UpdateStatus.Ready) {
    restartToInstall(info.release.version)
    return
  }
  installRequested = true
  bridge.send({ type: 'update.install' })
}

export const receiveUpdateRestart = (): void => closeApplication()

export const cancelUpdateDownload = (): void => {
  installRequested = false
  bridge.send({ type: 'update.cancel' })
}

export const openReleasePage = (info: UpdateInfo): void => bridge.send({ type: 'link.open', url: info.release?.url ?? info.releasesPage })

export const requestReleaseHistory = (): void => {
  const { history, historyLoading, startHistory } = useUpdateStore.getState()
  if (history === null && !historyLoading) {
    startHistory()
    bridge.send({ type: 'update.history' })
  }
}

export const retryReleaseHistory = (): void => {
  useUpdateStore.getState().startHistory()
  bridge.send({ type: 'update.history' })
}

export const receiveReleaseHistory = (releases: ReleaseHistoryEntry[] | undefined, error: string | undefined): void => useUpdateStore.getState().setHistory(releases ?? null, error ?? null)

export const openReleaseHistoryPage = (entry: ReleaseHistoryEntry): void => bridge.send({ type: 'link.open', url: entry.pageUrl })

export const showUpdateDialog = (): void => {
  useUiStore.getState().closeSettings()
  useUpdateStore.getState().openDialog()
}

export const closeUpdateDialog = (): void => {
  useUpdateStore.getState().closeDialog()
  focusActivePane()
}

export const receiveUpdateState = (info: UpdateInfo): void => {
  useUpdateStore.getState().setInfo(info)
  if (!installRequested || info.status === UpdateStatus.Downloading) {
    return
  }
  if (info.status === UpdateStatus.Ready && info.release) {
    restartToInstall(info.release.version)
  } else if (info.status !== UpdateStatus.Checking) {
    installRequested = false
  }
}
