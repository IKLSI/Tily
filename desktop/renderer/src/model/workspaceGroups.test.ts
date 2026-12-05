import { describe, expect, it } from 'vitest'
import { createWorkspace, DEFAULT_GIT_GRAPH, EXPLORER_DEFAULT, SIDEBAR_DEFAULT, type Session, type Workspace, type WorkspaceGroup } from './session'
import { canMoveGroup, groupBounds, groupLandingId, nextGroupName, settleGroups, workspaceBlocks } from './workspaceGroups'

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

  it('numérote le plus petit nom de groupe libre', () => {
    expect(nextGroupName(sessionOf([], []))).toBe('Groupe 1')
    expect(nextGroupName(sessionOf([], [{ id: 'g1', name: 'Groupe 1' }]))).toBe('Groupe 2')
    expect(nextGroupName(sessionOf([], [{ id: 'g2', name: 'Groupe 2' }, { id: 'g3', name: 'Groupe 3' }]))).toBe('Groupe 1')
    expect(nextGroupName(sessionOf([], [{ id: 'g1', name: 'Groupe 1' }, { id: 'g3', name: 'Groupe 3' }]))).toBe('Groupe 2')
  })

  it('indique si un groupe peut monter ou descendre', () => {
    const session = sessionOf([workspaceIn('x'), workspaceIn('a', 'g1'), workspaceIn('b', 'g1')], [{ id: 'g1', name: 'Front' }])

    expect(canMoveGroup(session, 'g1', -1)).toBe(true)
    expect(canMoveGroup(session, 'g1', 1)).toBe(false)
    expect(canMoveGroup(session, 'absent', -1)).toBe(false)
    expect(canMoveGroup(session, 'absent', 1)).toBe(false)
  })

  it('renseigne le premier membre et le workspace qui suit chaque bloc', () => {
    const session = sessionOf([workspaceIn('a', 'g1'), workspaceIn('b', 'g1'), workspaceIn('libre')], [{ id: 'g1', name: 'Front' }])

    const blocks = workspaceBlocks(session)

    expect(blocks[0]?.firstMemberId).toBe(session.workspaces[0]?.id)
    expect(blocks[0]?.afterWorkspaceId).toBe(session.workspaces[2]?.id)
    expect(blocks[1]?.afterWorkspaceId).toBeUndefined()
  })

  it('réutilise les blocs inchangés entre deux appels', () => {
    const session = sessionOf([workspaceIn('a', 'g1'), workspaceIn('libre')], [{ id: 'g1', name: 'Front' }])

    const first = workspaceBlocks(session)
    const second = workspaceBlocks({ ...session })

    expect(second[0]).toBe(first[0])
    expect(second[1]).toBe(first[1])
  })

  it('ramène une cible à l’intérieur d’un groupe devant son premier membre', () => {
    const session = sessionOf([workspaceIn('x'), workspaceIn('a', 'g1'), workspaceIn('b', 'g1')], [{ id: 'g1', name: 'Front' }])

    expect(groupLandingId(session, session.workspaces[2]?.id)).toBe(session.workspaces[1]?.id)
    expect(groupLandingId(session, session.workspaces[0]?.id)).toBe(session.workspaces[0]?.id)
    expect(groupLandingId(session, undefined)).toBeUndefined()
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
