import type { ChangeEvent } from 'react'
import type { NotificationSettings, SettingsSnapshot } from '../../../bridge/messages'
import { InfoTip } from '../../../components/InfoTip'
import { McpSettingsField } from './McpSettingsField'
import { SettingsField } from './SettingsField'
import { SettingsPanel } from './SettingsPanel'
import { SETTINGS_CHECKBOX, SETTINGS_PRIMARY, SETTINGS_ROW, SETTINGS_SECONDARY } from './settingsStyles'

interface AgentSettingsSectionProps {
  title: string
  agents: SettingsSnapshot['agents']
  mcp: SettingsSnapshot['mcp']
  notifications: NotificationSettings
  onNotificationsChange: (patch: Partial<NotificationSettings>) => void
  onInstallHooks: () => void
  onRemoveHooks: () => void
}

const CHECKBOX_ROW = `${SETTINGS_ROW} min-h-[30px]`

export function AgentSettingsSection({ title, agents, mcp, notifications, onNotificationsChange, onInstallHooks, onRemoveHooks }: AgentSettingsSectionProps) {
  const handleCompanionsChange = (event: ChangeEvent<HTMLInputElement>) => onNotificationsChange({ companions: event.target.checked })
  const handleSubagentsChange = (event: ChangeEvent<HTMLInputElement>) => onNotificationsChange({ companionSubagents: event.target.checked })

  return (
    <SettingsPanel title={title}>
      <SettingsField
        label="Hooks Claude Code"
        tip={`Claude Code signale ses états (en cours, en attente, terminé, en erreur) par des hooks qui exécutent ${agents.script}. Sans hooks, un processus claude ou codex est affiché « État inconnu ». Les états sont écrits dans ${agents.stateDirectory} et purgés à chaque nouveau terminal.`}
      >
        <span className="flex items-center gap-3">
          <span className={`min-w-0 flex-1 text-tily-sm ${agents.hooksInstalled ? 'text-tily-green' : 'text-tily-warning'}`}>{agents.hooksInstalled ? 'Installés' : 'Non installés'}</span>
          {agents.hooksInstalled ? (
            <button type="button" className={`${SETTINGS_SECONDARY} min-w-[120px]`} data-tip={`Retire les hooks Tily de ${agents.settingsFile}, sans toucher au reste`} onClick={onRemoveHooks}>
              Retirer
            </button>
          ) : (
            <button type="button" className={`${SETTINGS_PRIMARY} min-w-[120px]`} data-tip={`Ajoute les hooks Tily dans ${agents.settingsFile} en gardant ses autres réglages et hooks ; effet aux prochaines sessions claude`} onClick={onInstallHooks}>
              Installer
            </button>
          )}
        </span>
      </SettingsField>
      <SettingsField label="Compagnons d’agents" tip="Une forme animée par agent Claude Code, posée dans le coin de son pane : anneau d’état, jauge du contexte, outil en cours, sous-agents. Les sous-agents et la jauge demandent les hooks à jour ; réinstallez-les si besoin.">
        <div className="flex flex-col">
          <span className={CHECKBOX_ROW}>
            <label className={SETTINGS_CHECKBOX}>
              <input type="checkbox" checked={notifications.companions} onChange={handleCompanionsChange} />
              Afficher les compagnons
            </label>
            <InfoTip text="Une forme par agent Claude Code, dans le coin de son pane." />
          </span>
          <span className={`${CHECKBOX_ROW} pl-6 ${notifications.companions ? '' : 'opacity-50'}`}>
            <label className={SETTINGS_CHECKBOX}>
              <input type="checkbox" checked={notifications.companionSubagents} disabled={!notifications.companions} onChange={handleSubagentsChange} />
              Afficher les sous-agents
            </label>
            <InfoTip text="Une petite forme par sous-agent en cours, à côté du compagnon." />
          </span>
        </div>
      </SettingsField>
      <McpSettingsField mcp={mcp} />
    </SettingsPanel>
  )
}
