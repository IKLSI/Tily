import { describe, expect, it } from 'vitest'
import { produce } from 'immer'
import { createTab, createWorkspace, emptySession } from '../model/session'
import { findTabs, insertTabs, sessionWithTabs, takeTabs } from './windowTransfers'

describe('transfert d’onglets entre fenêtres', () => {
  it('retire un onglet sans vider le workspace et choisit un nouvel onglet actif', () => {
    const workspace = createWorkspace('projet', '/tmp/a', 'zsh')
    const second = createTab('/tmp/b', 'zsh')
    workspace.tabs.push(second)
    const session = { ...emptySession(), workspaces: [workspace], active: workspace.id }
    let taken: ReturnType<typeof takeTabs> = []
    const next = produce(session, (draft) => {
      taken = takeTabs(draft, [workspace.tabs[0]!.id])
    })
    expect(taken).toHaveLength(1)
    expect(structuredClone(taken[0]!.tab).id).toBe(workspace.tabs[0]!.id)
    expect(next.workspaces[0]!.tabs.map((tab) => tab.id)).toEqual([second.id])
    expect(next.workspaces[0]!.active).toBe(second.id)
    expect(next.closed).toEqual([])
  })

  it('supprime le workspace dont le dernier onglet part', () => {
    const first = createWorkspace('a', '/tmp/a', 'zsh')
    const other = createWorkspace('b', '/tmp/b', 'zsh')
    const session = { ...emptySession(), workspaces: [first, other], active: first.id }
    const next = produce(session, (draft) => {
      takeTabs(draft, [first.tabs[0]!.id])
    })
    expect(next.workspaces.map((workspace) => workspace.id)).toEqual([other.id])
    expect(next.active).toBe(other.id)
  })

  it('rattache dans le workspace d’origine s’il existe, sinon le recrée', () => {
    const workspace = createWorkspace('projet', '/tmp/a', 'zsh')
    const returning = createTab('/tmp/c', 'zsh')
    const session = { ...emptySession(), workspaces: [workspace], active: workspace.id }
    const merged = produce(session, (draft) => insertTabs(draft, [{ workspaceId: workspace.id, workspaceName: 'projet', tab: returning }]))
    expect(merged.workspaces).toHaveLength(1)
    expect(merged.workspaces[0]!.tabs.at(-1)!.id).toBe(returning.id)
    const recreated = sessionWithTabs([{ workspaceId: 'disparu', workspaceName: 'ancien', tab: returning }])
    expect(recreated.workspaces[0]).toMatchObject({ id: 'disparu', name: 'ancien', active: returning.id })
    expect(recreated.active).toBe('disparu')
  })

  it('retrouve les onglets demandés dans tous les workspaces', () => {
    const first = createWorkspace('a', '/tmp/a', 'zsh')
    const second = createWorkspace('b', '/tmp/b', 'zsh')
    const session = { ...emptySession(), workspaces: [first, second] }
    expect(findTabs(session, [second.tabs[0]!.id, 'inconnu']).map((tab) => tab.id)).toEqual([second.tabs[0]!.id])
    expect(findTabs(session, [])).toEqual([])
  })
})
