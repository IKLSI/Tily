import { HookAgent, type SettingsSnapshot } from '../../../bridge/messages'
import { AgentHooksField } from './AgentHooksField'
import { McpSettingsField } from './McpSettingsField'
import { SettingsPanel } from './SettingsPanel'

interface AgentSettingsSectionProps {
  title: string
  agents: SettingsSnapshot['agents']
  mcp: SettingsSnapshot['mcp']
  onInstallHooks: (agent: HookAgent) => void
  onRemoveHooks: (agent: HookAgent) => void
}

export function AgentSettingsSection({ title, agents, mcp, onInstallHooks, onRemoveHooks }: AgentSettingsSectionProps) {
  const handleInstallClaude = () => onInstallHooks(HookAgent.Claude)
  const handleRemoveClaude = () => onRemoveHooks(HookAgent.Claude)
  const handleInstallCodex = () => onInstallHooks(HookAgent.Codex)
  const handleRemoveCodex = () => onRemoveHooks(HookAgent.Codex)

  return (
    <SettingsPanel title={title}>
      <AgentHooksField
        label="Hooks Claude Code"
        tip={`Claude Code signale ses états (en cours, en attente, terminé, en erreur) par des hooks qui exécutent ${agents.script}. Sans hooks, un processus claude est affiché « État inconnu ». Les états sont écrits dans ${agents.stateDirectory} et purgés à chaque nouveau terminal.`}
        installed={agents.hooksInstalled}
        file={agents.settingsFile}
        installTip={`Ajoute les hooks Tily dans ${agents.settingsFile} en gardant ses autres réglages et hooks ; effet aux prochaines sessions claude`}
        onInstall={handleInstallClaude}
        onRemove={handleRemoveClaude}
      />
      <AgentHooksField
        label="Hooks Codex CLI"
        tip={`Codex CLI signale ses états (en cours, en attente, terminé) par des hooks qui exécutent ${agents.script}. Codex n’exécute un nouveau hook qu’après son approbation : dans Codex, tapez /hooks puis t. Sans hooks, un processus codex est affiché « État inconnu ».`}
        installed={agents.codexHooksInstalled}
        file={agents.codexHooksFile}
        installTip={`Ajoute les hooks Tily dans ${agents.codexHooksFile} en gardant ses autres hooks ; à approuver ensuite dans Codex par /hooks`}
        onInstall={handleInstallCodex}
        onRemove={handleRemoveCodex}
      />
      <McpSettingsField mcp={mcp} />
    </SettingsPanel>
  )
}
