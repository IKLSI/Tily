import { describe, expect, it } from 'vitest'
import { createTab, createWorkspace, emptySession, type Session, type Workspace } from '../model/session'
import { appendTab, insertTabAt, removeTabAt, shiftTabIn } from './tabMutations'

const workspaceWithTabs = (name: string, count: number): Workspace => {
  const workspace = createWorkspace(name, '/tmp', 'zsh')
  for (let index = 1; index < count; index++) {
    workspace.tabs.push(createTab('/tmp', 'zsh'))
  }
  return workspace
}

const sessionOf = (...workspaces: Workspace[]): Session => ({ ...emptySession(), workspaces, active: workspaces[0]?.id ?? '' })

const tabIds = (workspace: Workspace): string[] => workspace.tabs.map((tab) => tab.id)

describe('tabMutations', () => {
  it('appendTab ajoute l’onglet en dernier et l’active', () => {
    const workspace = workspaceWithTabs('A', 2)
    const tab = createTab('/tmp', 'zsh')

    appendTab(workspace, tab)

    expect(workspace.tabs.at(-1)).toBe(tab)
    expect(workspace.active).toBe(tab.id)
  })

  it('insertTabAt insère avant l’onglet visé, ou en dernier s’il est inconnu', () => {
    const workspace = workspaceWithTabs('A', 2)
    const [first, second] = workspace.tabs
    const before = createTab('/tmp', 'zsh')
    const last = createTab('/tmp', 'zsh')

    insertTabAt(workspace, before, second!.id)
    insertTabAt(workspace, last, 'inconnu')

    expect(tabIds(workspace)).toEqual([first!.id, before.id, second!.id, last.id])
    expect(workspace.active).toBe(last.id)
  })

  it('shiftTabIn déplace un onglet et ignore un déplacement hors bornes', () => {
    const workspace = workspaceWithTabs('A', 3)
    const [first, second, third] = workspace.tabs

    shiftTabIn(workspace, 0, 1)
    shiftTabIn(workspace, 2, 1)
    shiftTabIn(workspace, -1, 1)

    expect(tabIds(workspace)).toEqual([second!.id, first!.id, third!.id])
  })

  it('removeTabAt active l’onglet voisin quand l’onglet actif disparaît', () => {
    const workspace = workspaceWithTabs('A', 3)
    const [, second, third] = workspace.tabs
    workspace.active = second!.id
    const session = sessionOf(workspace)

    removeTabAt(session, workspace, 1)

    expect(workspace.active).toBe(third!.id)
  })

  it('removeTabAt supprime le workspace vidé et passe sa note au workspace d’accueil', () => {
    const source = workspaceWithTabs('Source', 1)
    source.note = 'note source'
    const heir = workspaceWithTabs('Accueil', 1)
    const session = sessionOf(source, heir)

    removeTabAt(session, source, 0, heir)

    expect(session.workspaces).toEqual([heir])
    expect(session.active).toBe(heir.id)
    expect(heir.note).toContain('note source')
  })
})
