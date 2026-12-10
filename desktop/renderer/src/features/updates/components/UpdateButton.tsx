import { useShallow } from 'zustand/react/shallow'
import { UpdateStatus, type UpdateInfo, type UpdateRelease } from '../../../bridge/updateMessages'
import { useUpdateStore } from '../updateStore'
import { downloadPercent, showUpdateDialog } from '../updateActions'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { Spinner } from '../../../components/Spinner'
import { UpdateDialog } from './UpdateDialog'

const tipOf = (info: UpdateInfo, release: UpdateRelease): string => {
  if (info.status === UpdateStatus.Failed && info.error) {
    return info.error
  }
  return info.status === UpdateStatus.Ready
    ? `Tily ${release.version} est prêt : installé à la fermeture de Tily, ou tout de suite en redémarrant`
    : `Tily ${release.version} est disponible (version actuelle ${info.current})`
}

const labelOf = (info: UpdateInfo, release: UpdateRelease): string => {
  if (info.status === UpdateStatus.Downloading) {
    return `Téléchargement ${downloadPercent(info)} %`
  }
  return info.status === UpdateStatus.Ready ? `Redémarrer pour ${release.version}` : `Mise à jour vers la ${release.version}`
}

export function UpdateButton() {
  const { info, dialogOpen } = useUpdateStore(useShallow((state) => ({ info: state.info, dialogOpen: state.dialogOpen })))
  const release = info?.release
  if (!info || !release) {
    return null
  }
  const failed = info.status === UpdateStatus.Failed
  const tone = failed ? 'bg-tily-warning/15 text-tily-warning hover:bg-tily-warning/25' : 'bg-tily-green/15 text-tily-green-deep hover:bg-tily-green/25'

  return (
    <>
      <button
        type="button"
        className={`mr-2 flex h-[28px] cursor-pointer items-center gap-2 rounded-tily-sm px-3 font-medium ${tone}`}
        data-tip={tipOf(info, release)}
        onClick={showUpdateDialog}
      >
        {info.status === UpdateStatus.Downloading ? <Spinner size={11} /> : <Icon name={IconName.Fetch} size={14} />}
        <span className="text-tily-sm">{labelOf(info, release)}</span>
      </button>
      {dialogOpen && <UpdateDialog info={info} release={release} />}
    </>
  )
}
