import type { SettingsSnapshot } from '../../../bridge/messages'
import { McpSettingsField } from './McpSettingsField'
import { SettingsField } from './SettingsField'
import { SettingsPanel } from './SettingsPanel'
import { SETTINGS_ACTION, SETTINGS_PRIMARY, SETTINGS_SECONDARY, SETTINGS_STATUS } from './settingsStyles'

interface AgentSettingsSectionProps {
  title: string
  agents: SettingsSnapshot['agents']
  mcp: SettingsSnapshot['mcp']
  onInstallHooks: () => void
  onRemoveHooks: () => void
}

export function AgentSettingsSection({ title, agents, mcp, onInstallHooks, onRemoveHooks }: AgentSettingsSectionProps) {
  return (
    <SettingsPanel title={title}>
      <SettingsField
        label="Hooks Claude Code"
        tip={`Claude Code signale ses états (en cours, en attente, terminé, en erreur) par des hooks qui exécutent ${agents.script}. Sans hooks, un processus claude ou codex est affiché « État inconnu ». Les états sont écrits dans ${agents.stateDirectory} et purgés à chaque nouveau terminal.`}
      >
        <span className="flex items-center gap-2">
          <span className={`${SETTINGS_STATUS} ${agents.hooksInstalled ? 'text-tily-green' : 'text-tily-warning'}`}>{agents.hooksInstalled ? 'Installés' : 'Non installés'}</span>
          {agents.hooksInstalled ? (
            <button type="button" className={`${SETTINGS_SECONDARY} ${SETTINGS_ACTION}`} data-tip={`Retire les hooks Tily de ${agents.settingsFile}, sans toucher au reste`} onClick={onRemoveHooks}>
              Retirer
            </button>
          ) : (
            <button type="button" className={`${SETTINGS_PRIMARY} ${SETTINGS_ACTION}`} data-tip={`Ajoute les hooks Tily dans ${agents.settingsFile} en gardant ses autres réglages et hooks ; effet aux prochaines sessions claude`} onClick={onInstallHooks}>
              Installer
            </button>
          )}
        </span>
      </SettingsField>
      <McpSettingsField mcp={mcp} />
    </SettingsPanel>
  )
}
