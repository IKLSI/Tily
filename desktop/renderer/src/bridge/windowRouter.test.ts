import { beforeEach, describe, expect, it } from 'vitest'
import { WindowRouter } from '../../../src/main/windowRouter'

const output = (pane: string, data = 'x') => `{"type":"terminal.output","pane":"${pane}","data":"${data}"}`
const stateLine = (pane: string) => `{"type":"agents.state","pane":"${pane}","state":"idle"}`

const createSinks = () => {
  const received = { main: [] as string[], windows: [] as Array<[number, string]>, all: [] as string[] }
  return {
    received,
    sinks: {
      toMain: (line: string) => received.main.push(line),
      toWindow: (windowId: number, line: string) => received.windows.push([windowId, line]),
      toAll: (line: string) => received.all.push(line),
    },
  }
}

describe('routage des messages de l’hôte entre fenêtres', () => {
  let router: WindowRouter
  beforeEach(() => {
    router = new WindowRouter()
  })

  it('envoie tout à la fenêtre principale sans propriétaire', () => {
    const { received, sinks } = createSinks()
    router.route(output('a'), sinks)
    expect(received.main).toEqual([output('a')])
  })

  it('diffuse les messages d’apparence à toutes les fenêtres', () => {
    const { received, sinks } = createSinks()
    router.assign(['a'], 7)
    router.route('{"type":"appearance.theme","pane":"a"}', sinks)
    expect(received.all).toHaveLength(1)
    expect(received.main).toHaveLength(0)
  })

  it('route vers la fenêtre propriétaire du pane, y compris pour les messages non terminal', () => {
    const { received, sinks } = createSinks()
    router.assign(['a'], 7)
    router.route(output('a'), sinks)
    router.route(stateLine('a'), sinks)
    router.route(output('b'), sinks)
    router.route('{"type":"settings.changed"}', sinks)
    expect(received.windows).toEqual([
      [7, output('a')],
      [7, stateLine('a')],
    ])
    expect(received.main).toEqual([output('b'), '{"type":"settings.changed"}'])
  })

  it('retombe sur le parse complet quand le pane est imbriqué ou échappé', () => {
    const { received, sinks } = createSinks()
    router.assign(['a'], 7)
    router.route('{"type":"x","data":{"pane":"b"},"pane":"a"}', sinks)
    router.route('{"type":"x","text":"{","pane":"a"}', sinks)
    router.route('{"type":"x","data":{"pane":"a"}}', sinks)
    expect(received.windows.map(([id]) => id)).toEqual([7, 7])
    expect(received.main).toEqual(['{"type":"x","data":{"pane":"a"}}'])
  })

  it('envoie à la fenêtre principale une ligne illisible', () => {
    const { received, sinks } = createSinks()
    router.assign(['a'], 7)
    router.route('{"type":"x","pane":"a', sinks)
    expect(received.main).toHaveLength(1)
  })

  it('retient les lignes d’un pane retenu puis les rend dans l’ordre', () => {
    const { received, sinks } = createSinks()
    router.hold(['a'])
    router.route(output('a', '1'), sinks)
    router.route(output('a', '2'), sinks)
    router.route(output('b'), sinks)
    expect(received.main).toEqual([output('b')])
    expect(router.flush(['a'])).toEqual([output('a', '1'), output('a', '2')])
    expect(router.flush(['a'])).toEqual([])
    router.route(output('a', '3'), sinks)
    expect(received.main).toHaveLength(2)
  })

  it('borne le nombre de lignes retenues en gardant les plus récentes', () => {
    const { sinks } = createSinks()
    router.hold(['a'])
    for (let index = 0; index < 5_100; index += 1) {
      router.route(output('a', String(index)), sinks)
    }
    const lines = router.flush(['a'])
    expect(lines).toHaveLength(5_000)
    expect(lines.at(-1)).toBe(output('a', '5099'))
    expect(lines[0]).toBe(output('a', '100'))
  })

  it('assigne, réattribue et libère la propriété des panes', () => {
    router.assign(['a', 'b'], 3)
    expect(router.ownerOf('a')).toBe(3)
    expect(router.panesOf(3)).toEqual(['a', 'b'])
    router.assign(['a'], null)
    expect(router.ownerOf('a')).toBeNull()
    router.releaseWindow(3)
    expect(router.panesOf(3)).toEqual([])
  })

  it('oublie le propriétaire et les lignes retenues d’un pane', () => {
    router.claim('a', 3)
    router.hold(['a'])
    router.forget('a')
    expect(router.ownerOf('a')).toBeNull()
    expect(router.flush(['a'])).toEqual([])
  })

  it('autorise les messages d’activité pour une fenêtre détachée', () => {
    expect(router.isDetachedMessageAllowed('activity.watch')).toBe(true)
    expect(router.isDetachedMessageAllowed('session.save')).toBe(false)
  })
})
