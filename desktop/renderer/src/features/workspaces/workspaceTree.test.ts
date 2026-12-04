import { describe, expect, it } from 'vitest'
import type { Session } from '../../model/session'
import { workspaceTreeUnfolded } from '../../model/workspaceTree'
import { setWorkspaceTreeFoldedIn, sortWorkspaceTreeIn } from './workspaceTreeMutations'

const sessionOf = (): Session =>
  ({
    active: 'w2',
    groups: [],
    workspaces: [
      { id: 'w1', name: 'zeta', tabs: [{ id: 't1', name: 'b10' }, { id: 't2', name: 'b2' }, { id: 't3', name: 'A' }] },
      { id: 'w2', name: 'Alpha', tabs: [{ id: 't4', name: 'x' }] },
      { id: 'w3', name: 'élan', tabs: [] },
    ],
  }) as unknown as Session

describe('workspaceTree', () => {
  it('trie workspaces et onglets par nom, accents et nombres compris', () => {
    const session = sessionOf()
    sortWorkspaceTreeIn(session)
    expect(session.workspaces.map((workspace) => workspace.name)).toEqual(['Alpha', 'élan', 'zeta'])
    expect(session.workspaces[2]?.tabs.map((tab) => tab.name)).toEqual(['A', 'b2', 'b10'])
  })

  it('garde l’identité des tableaux déjà triés', () => {
    const session = sessionOf()
    sortWorkspaceTreeIn(session)
    const { workspaces } = session
    const tabs = workspaces[2]?.tabs
    sortWorkspaceTreeIn(session)
    expect(session.workspaces).toBe(workspaces)
    expect(session.workspaces[2]?.tabs).toBe(tabs)
  })

  it('replie puis déplie tous les workspaces', () => {
    const session = sessionOf()
    expect(workspaceTreeUnfolded(session)).toBe(true)
    setWorkspaceTreeFoldedIn(session, true)
    expect(workspaceTreeUnfolded(session)).toBe(false)
    setWorkspaceTreeFoldedIn(session, false)
    expect(session.workspaces.every((workspace) => workspace.expanded === true)).toBe(true)
  })

  it('range les groupes d’abord, puis les workspaces libres', () => {
    const session = {
      active: 'w1',
      groups: [
        { id: 'gz', name: 'Zen' },
        { id: 'ga', name: 'Api' },
      ],
      workspaces: [
        { id: 'w1', name: 'libre', tabs: [] },
        { id: 'w2', name: 'b', group: 'gz', tabs: [] },
        { id: 'w3', name: 'a', group: 'gz', tabs: [] },
        { id: 'w4', name: 'x', group: 'ga', tabs: [] },
      ],
    } as unknown as Session

    sortWorkspaceTreeIn(session)

    expect(session.workspaces.map((workspace) => workspace.name)).toEqual(['x', 'a', 'b', 'libre'])
  })

  it('replie et déplie aussi les groupes', () => {
    const session = { ...sessionOf(), groups: [{ id: 'g', name: 'G' }] } as Session

    setWorkspaceTreeFoldedIn(session, true)
    expect(session.groups[0]?.collapsed).toBe(true)
    expect(workspaceTreeUnfolded(session)).toBe(false)
    setWorkspaceTreeFoldedIn(session, false)
    expect(workspaceTreeUnfolded(session)).toBe(true)
  })
})
