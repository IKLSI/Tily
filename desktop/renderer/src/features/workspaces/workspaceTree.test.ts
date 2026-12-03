import { describe, expect, it } from 'vitest'
import type { Session } from '../../model/session'
import { workspaceTreeUnfolded } from '../../model/workspaceTree'
import { setWorkspaceTreeFoldedIn, sortWorkspaceTreeIn } from './workspaceTreeMutations'

const sessionOf = (): Session =>
  ({
    active: 'w2',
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
})
