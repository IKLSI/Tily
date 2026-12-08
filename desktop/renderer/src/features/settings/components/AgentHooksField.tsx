import { SettingsField } from './SettingsField'
import { SETTINGS_ACTION, SETTINGS_PRIMARY, SETTINGS_SECONDARY, SETTINGS_STATUS } from './settingsStyles'

interface AgentHooksFieldProps {
  label: string
  tip: string
  installed: boolean
  file: string
  installTip: string
  onInstall: () => void
  onRemove: () => void
}

export function AgentHooksField({ label, tip, installed, file, installTip, onInstall, onRemove }: AgentHooksFieldProps) {
  return (
    <SettingsField label={label} tip={tip}>
      <span className="flex items-center gap-2">
        <span className={`${SETTINGS_STATUS} ${installed ? 'text-tily-green' : 'text-tily-warning'}`}>{installed ? 'Installés' : 'Non installés'}</span>
        {installed ? (
          <button type="button" className={`${SETTINGS_SECONDARY} ${SETTINGS_ACTION}`} data-tip={`Retire les hooks Tily de ${file}, sans toucher au reste`} onClick={onRemove}>
            Retirer
          </button>
        ) : (
          <button type="button" className={`${SETTINGS_PRIMARY} ${SETTINGS_ACTION}`} data-tip={installTip} onClick={onInstall}>
            Installer
          </button>
        )}
      </span>
    </SettingsField>
  )
}
