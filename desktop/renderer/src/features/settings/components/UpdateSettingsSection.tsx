import type { ChangeEvent } from 'react'
import { UpdateStatus, type UpdateInfo, type UpdateSettings } from '../../../bridge/updateMessages'
import { useUpdateStore } from '../../updates/updateStore'
import { checkForUpdates, downloadPercent, formatTime, showUpdateDialog } from '../../updates/updateActions'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { Spinner } from '../../../components/Spinner'
import { SettingsField } from './SettingsField'
import { SettingsPanel } from './SettingsPanel'
import { BUTTON_FILLED, ICON_BUTTON } from '../../../components/controlStyles'
import { SETTINGS_CHECKBOX } from './settingsStyles'

interface UpdateSettingsSectionProps {
  title: string
  updates: UpdateSettings
  onChange: (patch: Partial<UpdateSettings>) => void
}

const CHECK_NOW = 'Rechercher maintenant'

const checkedSuffix = (info: UpdateInfo): string => (info.checkedAt ? ` · vérifié à ${formatTime(info.checkedAt)}` : '')

const describe = (info: UpdateInfo | null): { text: string; tone: string } => {
  if (!info || info.status === UpdateStatus.Idle) {
    return { text: 'Pas encore vérifié.', tone: 'text-tily-muted' }
  }
  switch (info.status) {
    case UpdateStatus.Checking:
      return { text: 'Vérification auprès de GitHub…', tone: 'text-tily-muted' }
    case UpdateStatus.UpToDate:
      return { text: `Tily ${info.current} est à jour${checkedSuffix(info)}.`, tone: 'text-tily-green' }
    case UpdateStatus.Downloading:
      return { text: `Téléchargement de Tily ${info.release?.version ?? ''} : ${downloadPercent(info)} %`, tone: 'text-tily-ink' }
    case UpdateStatus.Ready:
      return { text: `Tily ${info.release?.version ?? ''} est téléchargé et vérifié : installé à la fermeture de Tily, ou tout de suite en redémarrant.`, tone: 'text-tily-green' }
    case UpdateStatus.Failed:
      return { text: info.error ?? 'La dernière vérification a échoué.', tone: 'text-tily-error' }
    case UpdateStatus.Available:
      return { text: `Tily ${info.release?.version ?? ''} est disponible (version actuelle ${info.current})${checkedSuffix(info)}.`, tone: 'text-tily-green' }
  }
}

export function UpdateSettingsSection({ title, updates, onChange }: UpdateSettingsSectionProps) {
  const info = useUpdateStore((state) => state.info)
  const { text, tone } = describe(info)
  const busy = info?.status === UpdateStatus.Checking || info?.status === UpdateStatus.Downloading
  const handleAutoCheckChange = (event: ChangeEvent<HTMLInputElement>) => onChange({ autoCheck: event.target.checked })
  const handleAutoInstallChange = (event: ChangeEvent<HTMLInputElement>) => onChange({ autoInstall: event.target.checked })

  return (
    <SettingsPanel title={title}>
      <SettingsField label="Recherche" tip="Au démarrage puis toutes les 6 heures, auprès des releases publiques du dépôt GitHub.">
        <label className={SETTINGS_CHECKBOX}>
          <input type="checkbox" checked={updates.autoCheck} onChange={handleAutoCheckChange} />
          Automatique
        </label>
      </SettingsField>
      <SettingsField label="Installation" tip="La nouvelle version est téléchargée et vérifiée en arrière-plan, puis installée à la prochaine fermeture de Tily, sans le relancer. « Installer et redémarrer » l’installe tout de suite. Décoché : rien n’est téléchargé sans votre clic.">
        <label className={SETTINGS_CHECKBOX}>
          <input type="checkbox" checked={updates.autoInstall} onChange={handleAutoInstallChange} />
          Automatique, à la fermeture de Tily
        </label>
      </SettingsField>
      <SettingsField label="État">
        <span className="flex items-center gap-2">
          {busy && <Spinner size={11} className="text-tily-green" />}
          <span className={`min-w-0 text-tily-sm ${tone}`}>{text}</span>
          {info?.release && (
            <button type="button" className={BUTTON_FILLED} onClick={showUpdateDialog}>
              Voir la mise à jour
            </button>
          )}
          <button type="button" className={`${ICON_BUTTON} size-[30px]`} aria-label={CHECK_NOW} aria-disabled={busy} data-tip={CHECK_NOW} onClick={busy ? undefined : checkForUpdates}>
            <Icon name={IconName.Refresh} />
          </button>
        </span>
      </SettingsField>
    </SettingsPanel>
  )
}
