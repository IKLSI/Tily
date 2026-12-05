export type BridgeOwner = 'host' | 'shell'

export interface BridgeRoute {
  readonly match: 'type' | 'prefix'
  readonly value: string
  readonly owner: BridgeOwner
  readonly web?: boolean
  readonly detached?: boolean
  readonly broadcast?: boolean
}

export const BRIDGE_MANIFEST: readonly BridgeRoute[] = [
  { match: 'type', value: 'app.ready', owner: 'host', web: true },
  { match: 'type', value: 'session.save', owner: 'host', web: true },
  { match: 'type', value: 'text.save', owner: 'host', web: true },
  { match: 'type', value: 'settings.get', owner: 'host', web: true },
  { match: 'type', value: 'settings.save', owner: 'host', web: true },
  { match: 'type', value: 'appearance.fontSize', owner: 'host', web: true },
  { match: 'type', value: 'appearance.projects', owner: 'host', web: true },
  { match: 'type', value: 'appearance.preview', owner: 'host', web: true },
  { match: 'type', value: 'appearance.projectColor', owner: 'host', web: true },
  { match: 'type', value: 'link.open', owner: 'host', web: true },
  { match: 'type', value: 'window.close', owner: 'host', web: true },
  { match: 'type', value: 'window.closeCancel', owner: 'host', web: true },
  { match: 'type', value: 'appearance.theme', owner: 'host', broadcast: true },
  { match: 'type', value: 'appearance.changed', owner: 'host', broadcast: true },
  { match: 'prefix', value: 'link.', owner: 'host', detached: true },
  { match: 'prefix', value: 'attention.', owner: 'host', web: true, detached: true },
  { match: 'prefix', value: 'agents.', owner: 'host', web: true, detached: true },
  { match: 'prefix', value: 'mcp.', owner: 'host', web: true },
  { match: 'prefix', value: 'terminal.', owner: 'host', web: true, detached: true },
  { match: 'prefix', value: 'projects.', owner: 'host', web: true },
  { match: 'prefix', value: 'context.', owner: 'host', web: true, detached: true },
  { match: 'prefix', value: 'files.', owner: 'host', web: true },
  { match: 'prefix', value: 'preview.', owner: 'host', web: true },
  { match: 'prefix', value: 'git.', owner: 'host', web: true },
  { match: 'prefix', value: 'worktrees.', owner: 'host', web: true },
  { match: 'prefix', value: 'forge.', owner: 'host', web: true },
  { match: 'prefix', value: 'clone.', owner: 'host', web: true },
  { match: 'prefix', value: 'update.', owner: 'host', web: true },
  { match: 'prefix', value: 'browser.', owner: 'host', web: true },
  { match: 'prefix', value: 'activity.', owner: 'host', web: true, detached: true },
  { match: 'type', value: 'window.hold', owner: 'shell' },
  { match: 'type', value: 'window.transfer', owner: 'shell' },
  { match: 'type', value: 'window.adopted', owner: 'shell' },
  { match: 'type', value: 'window.release', owner: 'shell' },
  { match: 'type', value: 'window.empty', owner: 'shell' },
  { match: 'type', value: 'dialog.pick', owner: 'shell' },
  { match: 'type', value: 'settings.export', owner: 'shell' },
  { match: 'type', value: 'settings.import', owner: 'shell' },
  { match: 'type', value: 'activity.watch', owner: 'shell' },
]

const matches = (route: BridgeRoute, type: string): boolean => (route.match === 'type' ? type === route.value : type.startsWith(route.value))

const accepts = (flag: 'web' | 'detached', type: string): boolean => BRIDGE_MANIFEST.some((route) => route[flag] === true && matches(route, type))

export const WEB_MESSAGE_TYPES: ReadonlySet<string> = new Set(BRIDGE_MANIFEST.filter((route) => route.web && route.match === 'type').map((route) => route.value))

export const WEB_MESSAGE_PREFIXES: readonly string[] = BRIDGE_MANIFEST.filter((route) => route.web && route.match === 'prefix').map((route) => route.value)

export const BROADCAST_TYPES: ReadonlySet<string> = new Set(BRIDGE_MANIFEST.filter((route) => route.broadcast).map((route) => route.value))

export const DETACHED_PREFIXES: readonly string[] = BRIDGE_MANIFEST.filter((route) => route.detached && route.match === 'prefix').map((route) => route.value)

export const isWebMessageAllowed = (type: string): boolean => accepts('web', type)

export const isDetachedMessageAllowed = (type: string): boolean => accepts('detached', type)

export const isShellMessage = (type: string): boolean => BRIDGE_MANIFEST.some((route) => route.owner === 'shell' && matches(route, type))
