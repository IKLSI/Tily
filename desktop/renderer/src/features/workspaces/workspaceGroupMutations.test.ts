import { describe, expect, it } from 'vitest'
import { createWorkspace, DEFAULT_GIT_GRAPH, EXPLORER_DEFAULT, MAX_GROUPS, SIDEBAR_DEFAULT, type Session, type Workspace, type WorkspaceGroup } from '../../model/session'
import { createGroupWithIn, dissolveGroupIn, joinGroupIn, leaveGroupIn, moveGroupBeforeIn, moveGroupIn, moveWorkspaceIn, moveWorkspaceToIn } from './workspaceGroupMutations'

const workspaceIn = (name: string, group?: string): Workspace => ({ ...createWorkspace(name, '/tmp', 'zsh'), id: name, group })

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

const layout = (session: Session): string[] => session.workspaces.map((workspace) => (workspace.group ? `${workspace.group}:${workspace.name}` : workspace.name))
const group = (id: string, collapsed?: boolean): WorkspaceGroup => ({ id, name: id, collapsed })

describe('workspaceGroupMutations', () => {
  it('crée un groupe avec un workspace', () => {
    const session = sessionOf([workspaceIn('a'), workspaceIn('b')])

    const groupId = createGroupWithIn(session, 'b')

    expect(session.groups).toHaveLength(1)
    expect(session.groups[0]?.name).toBe('Groupe 1')
    expect(session.workspaces[1]?.group).toBe(groupId)
  })

  it('range un workspace en fin de groupe', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'g'), workspaceIn('c')], [group('g')])

    joinGroupIn(session, 'c', 'g')

    expect(layout(session)).toEqual(['g:a', 'g:b', 'g:c'])
  })

  it('sort un workspace du groupe, juste après lui', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'g'), workspaceIn('c')], [group('g')])

    leaveGroupIn(session, 'a')

    expect(layout(session)).toEqual(['g:b', 'a', 'c'])
  })

  it('dissout un groupe en gardant ses workspaces', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'g')], [group('g')])

    dissolveGroupIn(session, 'g')

    expect(layout(session)).toEqual(['a', 'b'])
  })

  it('dépose un workspace devant un autre dans un groupe', () => {
    const session = sessionOf([workspaceIn('a'), workspaceIn('b', 'g'), workspaceIn('c', 'g')], [group('g')])

    moveWorkspaceToIn(session, 'a', 'c', 'g')

    expect(layout(session)).toEqual(['g:b', 'g:a', 'g:c'])
  })

  it('échange deux voisins du même groupe', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'g')], [group('g')])

    moveWorkspaceIn(session, 'a', 1)

    expect(layout(session)).toEqual(['g:b', 'g:a'])
  })

  it('sort du groupe à sa limite', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'g')], [group('g')])

    moveWorkspaceIn(session, 'b', 1)

    expect(layout(session)).toEqual(['g:a', 'b'])
  })

  it('entre dans le groupe voisin déplié', () => {
    const session = sessionOf([workspaceIn('a'), workspaceIn('b', 'g')], [group('g')])

    moveWorkspaceIn(session, 'a', 1)

    expect(layout(session)).toEqual(['g:a', 'g:b'])
  })

  it('passe par-dessus un groupe replié', () => {
    const session = sessionOf([workspaceIn('a'), workspaceIn('b', 'g'), workspaceIn('c', 'g')], [group('g', true)])

    moveWorkspaceIn(session, 'a', 1)

    expect(layout(session)).toEqual(['g:b', 'g:c', 'a'])
  })

  it('monte un groupe au-dessus du workspace précédent', () => {
    const session = sessionOf([workspaceIn('x'), workspaceIn('a', 'g'), workspaceIn('b', 'g')], [group('g')])

    moveGroupIn(session, 'g', -1)

    expect(layout(session)).toEqual(['g:a', 'g:b', 'x'])
  })

  it('descend un groupe sous un autre groupe', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'h'), workspaceIn('c', 'h')], [group('g'), group('h')])

    moveGroupIn(session, 'g', 1)

    expect(layout(session)).toEqual(['h:b', 'h:c', 'g:a'])
  })

  it('déplace un groupe entier devant un workspace', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'g'), workspaceIn('c')], [group('g')])

    moveGroupBeforeIn(session, 'g', undefined)

    expect(layout(session)).toEqual(['c', 'g:a', 'g:b'])
  })

  it('ne fait rien quand un workspace rejoint son propre groupe', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'g'), workspaceIn('c')], [group('g')])
    const workspaces = session.workspaces

    joinGroupIn(session, 'a', 'g')

    expect(session.workspaces).toBe(workspaces)
    expect(layout(session)).toEqual(['g:a', 'g:b', 'c'])
  })

  it('ne modifie pas le tableau quand le workspace est déposé à sa place', () => {
    const session = sessionOf([workspaceIn('a'), workspaceIn('b', 'g'), workspaceIn('c', 'g')], [group('g')])
    const workspaces = session.workspaces

    moveWorkspaceToIn(session, 'b', 'c', 'g')
    moveWorkspaceToIn(session, 'c', undefined, 'g')
    moveWorkspaceToIn(session, 'b', 'b', 'g')

    expect(session.workspaces).toBe(workspaces)
    expect(layout(session)).toEqual(['a', 'g:b', 'g:c'])
  })

  it('ne modifie pas le tableau quand le groupe est déposé à sa place', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b', 'g'), workspaceIn('c'), workspaceIn('d', 'h')], [group('g'), group('h')])
    const workspaces = session.workspaces

    moveGroupBeforeIn(session, 'g', 'c')
    moveGroupBeforeIn(session, 'h', undefined)
    moveGroupBeforeIn(session, 'g', 'a')

    expect(session.workspaces).toBe(workspaces)
  })

  it('ne crée pas de groupe pour le seul membre de son groupe', () => {
    const session = sessionOf([workspaceIn('a', 'g'), workspaceIn('b')], [group('g')])

    const groupId = createGroupWithIn(session, 'a')

    expect(groupId).toBe('g')
    expect(session.groups).toHaveLength(1)
    expect(session.workspaces[0]?.group).toBe('g')
  })

  it('refuse de créer un groupe au-delà du maximum', () => {
    const groups = Array.from({ length: MAX_GROUPS }, (_, index) => group(`g${index}`))
    const session = sessionOf([workspaceIn('a')], groups)

    expect(createGroupWithIn(session, 'a')).toBeUndefined()
    expect(session.groups).toHaveLength(MAX_GROUPS)
    expect(session.workspaces[0]?.group).toBeUndefined()
  })
})
