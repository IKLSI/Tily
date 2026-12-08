import { describe, expect, it } from 'vitest'
import { createTab, createWorkspace, type Workspace } from '../model/session'
import { insertTabAt, shiftTabIn } from './tabMutations'

const workspaceWithTabs = (name: string, count: number): Workspace => {
  const workspace = createWorkspace(name, '/tmp', 'zsh')
  for (let index = 1; index < count; index++) {
    workspace.tabs.push(createTab('/tmp', 'zsh'))
  }
  return workspace
}

const tabIds = (workspace: Workspace): string[] => workspace.tabs.map((tab) => tab.id)

describe('tabMutations', () => {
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
})
