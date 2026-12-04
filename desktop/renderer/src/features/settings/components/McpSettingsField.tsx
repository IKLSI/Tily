import type { McpServerInfo } from '../../../bridge/mcpMessages'
import { installMcpServer, removeMcpServer } from '../../mcp/mcpRequests'
import { SettingsField } from './SettingsField'
import { SETTINGS_PRIMARY, SETTINGS_SECONDARY } from './settingsStyles'

interface McpSettingsFieldProps {
  mcp: McpServerInfo
}

const sameFile = (left: string | undefined, right: string): boolean => left?.toLowerCase() === right.toLowerCase()

const describe = (mcp: McpServerInfo): { text: string; tone: string } => {
  if (!mcp.installed) {
    return { text: 'Désactivé', tone: 'text-tily-warning' }
  }
  if (mcp.error) {
    return { text: `Déclaré, mais ${mcp.error}`, tone: 'text-tily-error' }
  }
  return { text: 'Activé', tone: 'text-tily-green' }
}

export function McpSettingsField({ mcp }: McpSettingsFieldProps) {
  const { text, tone } = describe(mcp)
  const otherCopy = mcp.installed && !sameFile(mcp.command, mcp.executable)

  return (
    <SettingsField
      label="Serveur MCP"
      tip={`Permet à Claude Code, lancé dans un pane, de lire cette instance de Tily (disposition, texte des terminaux, commandes) et de la piloter : onglets, splits, commandes, worktrees. Agir sur un terminal qu’il n’a pas créé demande votre accord. Canal local réservé à votre compte macOS, jamais le réseau. Exécutable : ${mcp.executable}`}
    >
      <span className="flex flex-col items-start gap-2">
        <span className={`text-tily-sm ${tone}`}>{text}</span>
        <span className="flex flex-wrap items-center gap-2">
          {mcp.installed && (
            <button type="button" className={`${SETTINGS_SECONDARY} min-w-[120px]`} data-tip={`Retire le serveur « tily » de ${mcp.configFile} et ferme le canal local`} onClick={removeMcpServer}>
              Désactiver
            </button>
          )}
          {(!mcp.installed || otherCopy) && mcp.available && (
            <button type="button" className={`${SETTINGS_PRIMARY} min-w-[120px]`} data-tip={`Déclare le serveur « tily » dans ${mcp.configFile} (niveau utilisateur de Claude Code) en gardant ses autres serveurs et réglages ; effet aux prochaines sessions claude`} onClick={installMcpServer}>
              {otherCopy ? 'Activer pour cette copie' : 'Activer'}
            </button>
          )}
        </span>
      </span>
      {!mcp.available && <span className="text-tily-xs text-tily-warning">{`tily-mcp est introuvable à côté de Tily : ${mcp.executable}`}</span>}
      {otherCopy && <span className="text-tily-xs text-tily-warning">{`Déclaré pour une autre copie de Tily : ${mcp.command ?? ''}.`}</span>}
    </SettingsField>
  )
}
