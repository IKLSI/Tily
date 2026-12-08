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
  return info.status === UpdateStatus.Ready ? `Redémarrer pour ${release.version}` : `Mise à jour ${release.version}`
}

export function UpdateButton() {
  const { info, dialogOpen } = useUpdateStore(useShallow((state) => ({ info: state.info, dialogOpen: state.dialogOpen })))
  const release = info?.release
  if (!info || !release) {
    return null
  }
  const failed = info.status === UpdateStatus.Failed
  const tone = failed ? 'border-tily-warning text-tily-warning' : 'border-tily-green text-tily-green-deep'

  return (
    <>
      <button
        type="button"
        className={`flex cursor-pointer items-center gap-1.5 rounded-tily-sm border px-2 py-[3px] hover:bg-tily-green-soft ${tone}`}
        data-tip={tipOf(info, release)}
        onClick={showUpdateDialog}
      >
        {info.status === UpdateStatus.Downloading ? <Spinner size={11} /> : <Icon name={IconName.Fetch} />}
        <span className="text-tily-sm">{labelOf(info, release)}</span>
      </button>
      {dialogOpen && <UpdateDialog info={info} release={release} />}
    </>
  )
}
