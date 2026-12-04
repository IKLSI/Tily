import { describe, expect, it } from 'vitest'
import { createWorkspace, DEFAULT_GIT_GRAPH, EXPLORER_DEFAULT, SIDEBAR_DEFAULT, type Session, type Workspace, type WorkspaceGroup } from './session'
import { groupBounds, nextGroupName, settleGroups, workspaceBlocks } from './workspaceGroups'

const workspaceIn = (name: string, group?: string): Workspace => ({ ...createWorkspace(name, '/tmp', 'zsh'), group })

const sessionOf = (workspaces: Workspace[], groups: WorkspaceGroup[] = []): Session => ({
  version: 2,
  workspaces,
  groups,
  active: workspaces[0]?.id ?? '',
  sidebar: SIDEBAR_DEFAULT,
  sidebarCollapsed: false,
  explorerWidth: EXPLORER_DEFAULT,
  gitGraph: DEFAULT_GIT_GRAPH,
  closed: [],
  favorites: [],
})

const names = (workspaces: Workspace[]): string[] => workspaces.map((workspace) => workspace.name)

describe('workspaceGroups', () => {
  it('découpe les workspaces en blocs', () => {
    const session = sessionOf([workspaceIn('a', 'g1'), workspaceIn('b', 'g1'), workspaceIn('libre')], [{ id: 'g1', name: 'Front' }])

    const blocks = workspaceBlocks(session)

    expect(blocks.map((block) => [block.group?.name, names(block.workspaces)])).toEqual([
      ['Front', ['a', 'b']],
      [undefined, ['libre']],
    ])
  })

  it('numérote le groupe suivant', () => {
    expect(nextGroupName(sessionOf([], [{ id: 'g1', name: 'A' }]))).toBe('Groupe 2')
  })

  it('donne les bornes d’un groupe', () => {
    const workspaces = [workspaceIn('x'), workspaceIn('a', 'g1'), workspaceIn('b', 'g1')]

    expect(groupBounds(workspaces, 'g1')).toEqual({ first: 1, last: 2 })
    expect(groupBounds(workspaces, 'absent')).toEqual({ first: -1, last: -1 })
  })

  it('détache un workspace d’un groupe inconnu et retire les groupes vides', () => {
    const session = sessionOf([workspaceIn('a', 'fantome')], [{ id: 'vide', name: 'Vide' }])

    settleGroups(session, session.active)

    expect(session.workspaces[0]?.group).toBeUndefined()
    expect(session.groups).toEqual([])
  })

  it('rassemble les membres d’un groupe', () => {
    const session = sessionOf([workspaceIn('a', 'g1'), workspaceIn('libre'), workspaceIn('b', 'g1')], [{ id: 'g1', name: 'Front' }])

    settleGroups(session, session.active)

    expect(names(session.workspaces)).toEqual(['a', 'b', 'libre'])
  })

  it('déplie le groupe du workspace devenu actif', () => {
    const session = sessionOf([workspaceIn('a'), workspaceIn('b', 'g1')], [{ id: 'g1', name: 'Front', collapsed: true }])
    const previous = session.active
    session.active = session.workspaces[1]!.id

    settleGroups(session, previous)

    expect(session.groups[0]?.collapsed).toBe(false)
  })
})
