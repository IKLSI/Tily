import { beforeEach, describe, expect, it } from 'vitest'
import { createWorkspace, DEFAULT_GIT_GRAPH, EXPLORER_DEFAULT, GROUP_NAME_MAX_CHARS, SIDEBAR_DEFAULT, type Session, type Workspace, type WorkspaceGroup } from '../model/session'
import { useSessionStore } from './sessionStore'

const workspaceIn = (name: string, group?: string): Workspace => ({ ...createWorkspace(name, '/tmp', 'zsh'), id: name, group })

const loaded = (workspaces: Workspace[], groups: WorkspaceGroup[]): void =>
  useSessionStore.getState().load({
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

const session = (): Session => {
  const current = useSessionStore.getState().session
  if (!current) {
    throw new Error('Session absente')
  }
  return current
}

describe('groupSlice', () => {
  beforeEach(() => {
    useSessionStore.setState({ session: null })
  })

  it('renomme un groupe en retirant les espaces autour', () => {
    loaded([workspaceIn('a', 'g')], [{ id: 'g', name: 'Front' }])

    useSessionStore.getState().renameGroup('g', '  Back  ')

    expect(session().groups[0]!.name).toBe('Back')
  })

  it('limite la longueur du nom d’un groupe', () => {
    loaded([workspaceIn('a', 'g')], [{ id: 'g', name: 'Front' }])

    useSessionStore.getState().renameGroup('g', 'x'.repeat(GROUP_NAME_MAX_CHARS + 50))

    expect(session().groups[0]!.name).toHaveLength(GROUP_NAME_MAX_CHARS)
  })

  it('ignore un nom vide', () => {
    loaded([workspaceIn('a', 'g')], [{ id: 'g', name: 'Front' }])

    useSessionStore.getState().renameGroup('g', '   ')

    expect(session().groups[0]!.name).toBe('Front')
  })

  it('replie puis déplie un groupe', () => {
    loaded([workspaceIn('a', 'g'), workspaceIn('b')], [{ id: 'g', name: 'Front' }])

    useSessionStore.getState().toggleGroup('g')
    expect(session().groups[0]!.collapsed).toBe(true)

    useSessionStore.getState().toggleGroup('g')
    expect(session().groups[0]!.collapsed).toBeUndefined()
  })

  it('change la couleur d’un groupe puis la retire', () => {
    loaded([workspaceIn('a', 'g')], [{ id: 'g', name: 'Front' }])

    useSessionStore.getState().setGroupColor('g', '#00ff00')
    expect(session().groups[0]!.color).toBe('#00ff00')

    useSessionStore.getState().setGroupColor('g', undefined)
    expect(session().groups[0]!.color).toBeUndefined()
  })

  it('replie et déplie tous les groupes', () => {
    loaded([workspaceIn('a', 'g'), workspaceIn('b', 'h')], [{ id: 'g', name: 'Front' }, { id: 'h', name: 'Back' }])

    useSessionStore.getState().setAllGroupsCollapsed(true)
    expect(session().groups.map((group) => group.collapsed)).toEqual([true, true])

    useSessionStore.getState().setAllGroupsCollapsed(false)
    expect(session().groups.map((group) => group.collapsed)).toEqual([undefined, undefined])
  })

  it('crée un workspace directement dans le groupe, après ses membres', () => {
    loaded([workspaceIn('a', 'g'), workspaceIn('b')], [{ id: 'g', name: 'Front' }])

    const workspaceId = useSessionStore.getState().newWorkspace('Nouveau', '/tmp', 'zsh', 'g')

    expect(session().workspaces.map((workspace) => workspace.name)).toEqual(['a', 'Nouveau', 'b'])
    expect(session().workspaces[1]!.group).toBe('g')
    expect(session().active).toBe(workspaceId)
  })
})
