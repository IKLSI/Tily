import { describe, expect, it } from 'vitest'
import hostBridgeSource from '../../../../backend/src/Tily.Host/Bridge/HostBridge.cs?raw'
import { BRIDGE_MANIFEST, isDetachedMessageAllowed, isShellMessage, isWebMessageAllowed } from '../../../src/main/bridgeManifest'

const HOST_BRIDGE_CONSTANTS: Record<string, string> = {
  'TerminalFeed.Prefix': '"terminal."',
  'BrowserFeed.Prefix': '"browser."',
}
const HOST_ONLY_TYPE_PREFIXES = ['host.']
const HOST_ONLY_TYPES: string[] = []

const rendererSources = import.meta.glob<string>('../**/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true })

const sentTypes = (): string[] => {
  const types = new Set<string>()
  for (const [path, source] of Object.entries(rendererSources)) {
    if (/\.test\.tsx?$/.test(path)) {
      continue
    }
    for (const match of source.matchAll(/\.send\(\{\s*type:\s*'([^']+)'/g)) {
      types.add(match[1] ?? '')
    }
  }

  return [...types].sort()
}

const readHostBridge = (): string => {
  let source = hostBridgeSource.replaceAll('\r\n', '\n')
  for (const [constant, literal] of Object.entries(HOST_BRIDGE_CONSTANTS)) {
    source = source.replaceAll(constant, literal)
  }

  return source
}

const dispatchMethods = (source: string): string =>
  [...source.matchAll(/private void Dispatch\w*\(/g)].map((method) => source.slice(method.index, source.indexOf('\n    }\n', method.index))).join('\n')

const dispatchPatterns = (source: string): Array<{ match: 'type' | 'prefix'; value: string }> => {
  const dispatch = dispatchMethods(source)
  const patterns: Array<{ match: 'type' | 'prefix'; value: string }> = []
  for (const match of dispatch.matchAll(/case "([^"]+)":/g)) {
    patterns.push({ match: 'type', value: match[1] ?? '' })
  }
  for (const match of dispatch.matchAll(/case var type when type\.StartsWith\("([^"]+)"/g)) {
    patterns.push({ match: 'prefix', value: match[1] ?? '' })
  }
  for (const match of dispatch.matchAll(/case var type when type\.StartsWith\(([A-Za-z]+\.Prefix)/g)) {
    patterns.push({ match: 'prefix', value: (HOST_BRIDGE_CONSTANTS[match[1] ?? ''] ?? '').replaceAll('"', '') })
  }

  return patterns
}

const receivePatterns = (source: string): Array<{ match: 'type' | 'prefix'; value: string }> =>
  [...source.matchAll(/json\.StartsWith\("([a-z]+\.)"/g)].map((match) => ({ match: 'prefix', value: match[1] ?? '' }))

const isCovered = (pattern: { match: 'type' | 'prefix'; value: string }): boolean =>
  BRIDGE_MANIFEST.some((route) => (pattern.match === 'type' ? route.match === 'type' ? route.value === pattern.value : pattern.value.startsWith(route.value) : route.value.startsWith(pattern.value)))

describe('manifeste des messages du pont', () => {
  it('accepte chaque message envoyé par le renderer', () => {
    const types = sentTypes()
    expect(types.length).toBeGreaterThan(30)
    const refused = types.filter((type) => !isWebMessageAllowed(type) && !isShellMessage(type))
    expect(refused).toEqual([])
  })

  it('accepte les messages du clonage de dépôt', () => {
    expect(isWebMessageAllowed('clone.plan')).toBe(true)
    expect(isWebMessageAllowed('clone.suggest')).toBe(true)
    expect(isWebMessageAllowed('clone.start')).toBe(true)
  })

  it('référence dans HostBridge.cs chaque entrée dont l’hôte est propriétaire', () => {
    const source = readHostBridge()
    const patterns = [...dispatchPatterns(source), ...receivePatterns(source)]
    const missing = BRIDGE_MANIFEST.filter((route) => route.owner === 'host' && !route.broadcast).filter(
      (route) =>
        !patterns.some((pattern) => (route.match === 'type' ? (pattern.match === 'type' ? pattern.value === route.value : route.value.startsWith(pattern.value)) : pattern.value.startsWith(route.value))),
    )
    expect(missing).toEqual([])
  })

  it('couvre chaque commande de Dispatch sauf les exclusions nommées', () => {
    const patterns = dispatchPatterns(readHostBridge())
    expect(patterns.length).toBeGreaterThan(30)
    const uncovered = patterns
      .filter((pattern) => !HOST_ONLY_TYPE_PREFIXES.some((prefix) => pattern.value.startsWith(prefix)) && !HOST_ONLY_TYPES.includes(pattern.value))
      .filter((pattern) => !isCovered(pattern))
    expect(uncovered).toEqual([])
  })

  it('autorise depuis une fenêtre détachée les préfixes prévus', () => {
    for (const type of ['terminal.input', 'link.open', 'context.open', 'attention.raise', 'agents.installHooks', 'activity.watch']) {
      expect(isDetachedMessageAllowed(type)).toBe(true)
    }
    for (const type of ['session.save', 'git.status', 'clone.start']) {
      expect(isDetachedMessageAllowed(type)).toBe(false)
    }
  })
})
