import { beforeEach, describe, expect, it } from 'vitest'
import { ProcessCategory, type ProcessUsage } from '../../bridge/activityMessages'
import { useActivityStore } from './activityStore'

const usage = (cpu: number): ProcessUsage => ({ id: 1, name: 'zsh', depth: 0, category: ProcessCategory.Terminal, cpu, ram: 10 })

describe('activityStore', () => {
  beforeEach(() => {
    useActivityStore.setState({ panes: [], host: [], electron: [] })
  })

  it('conserve les tableaux quand le contenu reçu est identique', () => {
    useActivityStore.getState().setUsage([{ paneId: 'a', processes: [usage(1)] }], [usage(2)])
    const { panes, host } = useActivityStore.getState()
    useActivityStore.getState().setUsage([{ paneId: 'a', processes: [usage(1)] }], [usage(2)])
    expect(useActivityStore.getState().panes).toBe(panes)
    expect(useActivityStore.getState().host).toBe(host)
  })

  it('ne remplace que le tableau modifié', () => {
    useActivityStore.getState().setUsage([{ paneId: 'a', processes: [usage(1)] }], [usage(2)])
    const { panes } = useActivityStore.getState()
    useActivityStore.getState().setUsage([{ paneId: 'a', processes: [usage(1)] }], [usage(3)])
    expect(useActivityStore.getState().panes).toBe(panes)
    expect(useActivityStore.getState().host[0]!.cpu).toBe(3)
  })

  it('remplace les processus Electron seulement s’ils changent', () => {
    useActivityStore.getState().setElectron([usage(1)])
    const { electron } = useActivityStore.getState()
    useActivityStore.getState().setElectron([usage(1)])
    expect(useActivityStore.getState().electron).toBe(electron)
    useActivityStore.getState().setElectron([usage(5)])
    expect(useActivityStore.getState().electron[0]!.cpu).toBe(5)
  })
})
