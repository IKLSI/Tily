import { beforeEach, describe, expect, it } from 'vitest'
import { createPane, createTab, createWorkspace, DEFAULT_GIT_GRAPH, EXPLORER_DEFAULT, isLeaf, PaneEdge, SIDEBAR_DEFAULT, SPLIT_DEPTH_MAX, SplitAxis, panesOf, splitLeaf, activeTab, type Session, type Tab, type Workspace, type WorkspaceGroup } from '../model/session'
import { useSessionStore } from './sessionStore'

const sessionOf = (workspaces: Workspace[]): Session => ({
  version: 1,
  workspaces,
  groups: [],
  active: workspaces[0]?.id ?? '',
  sidebar: SIDEBAR_DEFAULT,
  sidebarCollapsed: false,
  explorerWidth: EXPLORER_DEFAULT,
  gitGraph: DEFAULT_GIT_GRAPH,
  closed: [],
  favorites: [],
})

const workspaceWithTabs = (name: string, tabCount: number): Workspace => {
  const workspace = createWorkspace(name, '/tmp/projet', 'zsh')
  for (let index = 1; index < tabCount; index++) {
    workspace.tabs.push(createTab(`/tmp/projet-${index}`, 'zsh'))
  }
  return workspace
}

const loaded = (workspaces: Workspace[], groups: WorkspaceGroup[] = []): void => useSessionStore.getState().load({ ...sessionOf(workspaces), groups })

const session = (): Session => {
  const current = useSessionStore.getState().session
  if (!current) {
    throw new Error('Session absente')
  }
  return current
}

describe('sessionStore', () => {
  beforeEach(() => {
    useSessionStore.setState({ session: null })
  })

  describe('closeTab et restoreTab', () => {
    it('ferme un onglet, le mémorise et active son voisin', () => {
      const workspace = workspaceWithTabs('A', 3)
      const [first, second, third] = workspace.tabs
      workspace.active = second!.id
      loaded([workspace])

      useSessionStore.getState().closeTab(second!.id)

      expect(session().workspaces[0]!.tabs.map((tab) => tab.id)).toEqual([first!.id, third!.id])
      expect(session().workspaces[0]!.active).toBe(third!.id)
      expect(session().closed).toHaveLength(1)
      expect(session().closed[0]).toMatchObject({ workspaceId: workspace.id, index: 1 })
    })

    it('rouvre l’onglet fermé à sa position avec de nouveaux identifiants', () => {
      const workspace = workspaceWithTabs('A', 3)
      const closedTab = workspace.tabs[1]!
      loaded([workspace])
      useSessionStore.getState().closeTab(closedTab.id)

      const restored = useSessionStore.getState().restoreTab()

      expect(restored).not.toBeNull()
      expect(restored!.tab.id).not.toBe(closedTab.id)
      expect(session().workspaces[0]!.tabs[1]!.id).toBe(restored!.tab.id)
      expect(session().workspaces[0]!.active).toBe(restored!.tab.id)
      expect(session().closed).toHaveLength(0)
    })

    it('supprime le workspace quand son dernier onglet est fermé et le recrée à la restauration avec sa note', () => {
      const kept = workspaceWithTabs('Gardé', 1)
      const emptied = workspaceWithTabs('Vidé', 1)
      emptied.note = 'à conserver'
      loaded([kept, emptied])
      useSessionStore.getState().selectWorkspace(emptied.id)

      useSessionStore.getState().closeTab(emptied.tabs[0]!.id)

      expect(session().workspaces.map((workspace) => workspace.id)).toEqual([kept.id])
      expect(session().active).toBe(kept.id)
      expect(session().closed[0]!.workspaceNote).toBe('à conserver')

      useSessionStore.getState().restoreTab()

      const recreated = session().workspaces.find((workspace) => workspace.id === emptied.id)
      expect(recreated).toMatchObject({ name: 'Vidé', note: 'à conserver' })
      expect(session().active).toBe(emptied.id)
    })

    it('rattache l’onglet rouvert au groupe existant de son workspace', () => {
      const first = { ...workspaceWithTabs('A', 2), group: 'g' }
      const second = { ...workspaceWithTabs('B', 1), group: 'g' }
      loaded([first, second], [{ id: 'g', name: 'Front' }])
      useSessionStore.getState().closeTab(first.tabs[1]!.id)

      useSessionStore.getState().restoreTab()

      expect(session().groups).toHaveLength(1)
      expect(session().workspaces.map((workspace) => workspace.group)).toEqual(['g', 'g'])
    })

    it('recrée le groupe du dernier membre fermé à la restauration, avec son nom et sa couleur', () => {
      const alone = { ...workspaceWithTabs('Seul', 1), group: 'g' }
      const other = workspaceWithTabs('Autre', 1)
      loaded([alone, other], [{ id: 'g', name: 'Front', color: '#ff0000', collapsed: true }])

      useSessionStore.getState().closeTab(alone.tabs[0]!.id)

      expect(session().groups).toEqual([])
      expect(session().closed[0]!.workspaceGroup).toEqual({ id: 'g', name: 'Front', color: '#ff0000', collapsed: true })

      useSessionStore.getState().restoreTab()

      expect(session().groups).toHaveLength(1)
      expect(session().groups[0]).toMatchObject({ id: 'g', name: 'Front', color: '#ff0000' })
      expect(session().workspaces.find((workspace) => workspace.id === alone.id)?.group).toBe('g')
    })

    it('ne garde que les derniers onglets fermés', () => {
      const workspace = workspaceWithTabs('A', 9)
      loaded([workspace])

      workspace.tabs.slice(0, 8).forEach((tab) => useSessionStore.getState().closeTab(tab.id))

      expect(session().closed).toHaveLength(5)
    })

    it('renvoie null sans onglet à rouvrir', () => {
      loaded([workspaceWithTabs('A', 1)])

      expect(useSessionStore.getState().restoreTab()).toBeNull()
    })
  })

  describe('closeGroup', () => {
  beforeEach(() => {
    useSessionStore.setState({ session: null })
  })

  it('ferme tous les workspaces du groupe en une fois et active un workspace restant', () => {
    const outside = workspaceWithTabs('Hors groupe', 1)
    const first = { ...workspaceWithTabs('A', 1), group: 'g' }
    const second = { ...workspaceWithTabs('B', 2), group: 'g' }
    loaded([outside, first, second], [{ id: 'g', name: 'Front' }])
    useSessionStore.getState().selectWorkspace(second.id)

    useSessionStore.getState().closeGroup('g')

    expect(session().workspaces.map((workspace) => workspace.id)).toEqual([outside.id])
    expect(session().groups).toEqual([])
    expect(session().active).toBe(outside.id)
    expect(session().closed).toHaveLength(3)
    expect(session().closed.filter((entry) => entry.workspaceGroup)).toHaveLength(2)
  })

  it('ne garde que les derniers onglets fermés', () => {
    const members = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((name) => ({ ...workspaceWithTabs(name, 1), group: 'g' }))
    loaded(members, [{ id: 'g', name: 'Front' }])

    useSessionStore.getState().closeGroup('g')

    expect(session().workspaces).toEqual([])
    expect(session().active).toBe('')
    expect(session().closed).toHaveLength(5)
  })

  it('ne fait rien pour un groupe inconnu', () => {
    loaded([workspaceWithTabs('A', 1)])
    const before = session()

    useSessionStore.getState().closeGroup('absent')

    expect(session()).toBe(before)
  })
})

describe('moveTab', () => {
    it('fusionne la note d’un workspace vidé dans le workspace cible', () => {
      const source = workspaceWithTabs('Source', 1)
      source.note = 'note source'
      const target = workspaceWithTabs('Cible', 1)
      target.note = 'note cible'
      loaded([source, target])

      useSessionStore.getState().moveTab(source.tabs[0]!.id, target.id)

      expect(session().workspaces.map((workspace) => workspace.id)).toEqual([target.id])
      expect(session().workspaces[0]!.note).toBe('note cible\n\nSource :\nnote source')
      expect(session().active).toBe(target.id)
    })

    it('insère l’onglet avant l’onglet visé dans le même workspace', () => {
      const workspace = workspaceWithTabs('A', 3)
      const [first, second, third] = workspace.tabs
      loaded([workspace])

      useSessionStore.getState().moveTab(third!.id, workspace.id, first!.id)

      expect(session().workspaces[0]!.tabs.map((tab) => tab.id)).toEqual([third!.id, first!.id, second!.id])
    })

    it('ne fait rien quand l’onglet est déplacé avant lui-même', () => {
      const workspace = workspaceWithTabs('A', 2)
      loaded([workspace])
      const before = session()

      useSessionStore.getState().moveTab(workspace.tabs[0]!.id, workspace.id, workspace.tabs[0]!.id)

      expect(session()).toBe(before)
    })
  })

  describe('splitPane et closePane', () => {
    it('divise le pane actif et active le nouveau pane', () => {
      const workspace = workspaceWithTabs('A', 1)
      loaded([workspace])

      useSessionStore.getState().splitPane(SplitAxis.Horizontal)

      const tab = activeTab(session().workspaces[0]!)
      expect(panesOf(tab.tree)).toHaveLength(2)
      expect(tab.active).not.toBe(workspace.tabs[0]!.active)
    })

    it('retire un pane d’un onglet divisé et réactive le premier pane', () => {
      const workspace = workspaceWithTabs('A', 1)
      loaded([workspace])
      useSessionStore.getState().splitPane(SplitAxis.Horizontal)
      const activeId = activeTab(session().workspaces[0]!).active

      useSessionStore.getState().closePane(activeId)

      const tab = activeTab(session().workspaces[0]!)
      expect(panesOf(tab.tree).map((pane) => pane.id)).toEqual([workspace.tabs[0]!.active])
      expect(tab.active).toBe(workspace.tabs[0]!.active)
      expect(session().closed).toHaveLength(0)
    })

    it('ferme l’onglet quand son dernier pane est fermé', () => {
      const workspace = workspaceWithTabs('A', 2)
      loaded([workspace])
      const lastPaneId = workspace.tabs[1]!.active

      useSessionStore.getState().closePane(lastPaneId)

      expect(session().workspaces[0]!.tabs).toHaveLength(1)
      expect(session().closed).toHaveLength(1)
    })

    it('ignore un pane inconnu', () => {
      loaded([workspaceWithTabs('A', 1)])
      const before = session()

      useSessionStore.getState().closePane('inconnu')

      expect(session()).toBe(before)
    })
  })

  describe('mergeTabIntoPane', () => {
    const tabsOf = (workspace: Workspace): string[] => workspace.tabs.map((tab) => tab.id)

    it('place l’onglet fusionné à droite du pane visé et en conserve les panes', () => {
      const workspace = workspaceWithTabs('A', 2)
      const [target, source] = workspace.tabs as [Tab, Tab]
      source.tree = splitLeaf(source.tree, source.active, SplitAxis.Vertical, createPane('/tmp/autre', 'zsh'))
      loaded([workspace])
      const movedPaneIds = panesOf(source.tree).map((pane) => pane.id)

      const merged = useSessionStore.getState().mergeTabIntoPane(source.id, target.active, PaneEdge.Right)

      const result = session().workspaces[0]!
      expect(merged).toBe(true)
      expect(tabsOf(result)).toEqual([target.id])
      const resultTab = result.tabs[0]!
      expect(panesOf(resultTab.tree).map((pane) => pane.id)).toEqual([target.active, ...movedPaneIds])
      expect(resultTab.active).toBe(source.active)
      expect(result.active).toBe(target.id)
      expect(session().closed).toHaveLength(0)
    })

    it('place l’onglet fusionné avant le pane visé pour le bord gauche ou haut', () => {
      const workspace = workspaceWithTabs('A', 2)
      const [target, source] = workspace.tabs as [Tab, Tab]
      loaded([workspace])

      useSessionStore.getState().mergeTabIntoPane(source.id, target.active, PaneEdge.Top)

      const tree = session().workspaces[0]!.tabs[0]!.tree
      expect(isLeaf(tree)).toBe(false)
      if (!isLeaf(tree)) {
        expect(tree.axis).toBe(SplitAxis.Vertical)
        expect(panesOf(tree).map((pane) => pane.id)).toEqual([source.active, target.active])
      }
    })

    it('active le workspace cible quand l’onglet vient d’un autre workspace et y reporte la note du workspace vidé', () => {
      const source = workspaceWithTabs('Source', 1)
      source.note = 'note source'
      const target = workspaceWithTabs('Cible', 1)
      target.note = 'note cible'
      loaded([source, target])

      useSessionStore.getState().mergeTabIntoPane(source.tabs[0]!.id, target.tabs[0]!.active, PaneEdge.Right)

      expect(session().workspaces.map((workspace) => workspace.id)).toEqual([target.id])
      expect(session().workspaces[0]!.note).toBe('note cible\n\nSource :\nnote source')
      expect(session().active).toBe(target.id)
    })

    it('active l’onglet voisin quand l’onglet fusionné était actif et que son workspace subsiste', () => {
      const workspace = workspaceWithTabs('A', 3)
      const [first, second, third] = workspace.tabs as [Tab, Tab, Tab]
      const other = workspaceWithTabs('B', 1)
      workspace.active = second.id
      loaded([workspace, other])

      useSessionStore.getState().mergeTabIntoPane(second.id, other.tabs[0]!.active, PaneEdge.Bottom)

      expect(tabsOf(session().workspaces[0]!)).toEqual([first.id, third.id])
      expect(session().workspaces[0]!.active).toBe(third.id)
    })

    it('ne fait rien pour le même onglet ou un pane inconnu', () => {
      const workspace = workspaceWithTabs('A', 2)
      loaded([workspace])
      const before = session()

      expect(useSessionStore.getState().mergeTabIntoPane(workspace.tabs[0]!.id, workspace.tabs[0]!.active, PaneEdge.Right)).toBe(false)
      expect(useSessionStore.getState().mergeTabIntoPane(workspace.tabs[0]!.id, 'inconnu', PaneEdge.Right)).toBe(false)
      expect(session()).toBe(before)
    })

    it('refuse une fusion dont la disposition dépasserait la profondeur acceptée par l’hôte', () => {
      const workspace = workspaceWithTabs('A', 2)
      const [target, source] = workspace.tabs as [Tab, Tab]
      for (let depth = 0; depth < SPLIT_DEPTH_MAX; depth++) {
        source.tree = splitLeaf(source.tree, source.active, SplitAxis.Horizontal, createPane('/tmp/profond', 'zsh'))
      }
      loaded([workspace])
      const before = session()

      const merged = useSessionStore.getState().mergeTabIntoPane(source.id, target.active, PaneEdge.Right)

      expect(merged).toBe(false)
      expect(session()).toBe(before)
    })
  })

  describe('déplacement de panes', () => {
    const tabWithSplit = (): { tab: Tab; first: string; second: string } => {
      const tab = createTab('/tmp/a', 'zsh')
      const second = createPane('/tmp/b', 'zsh')
      tab.tree = splitLeaf(tab.tree, tab.active, SplitAxis.Horizontal, second)
      return { tab, first: tab.active, second: second.id }
    }

    it('place un pane au bord d’un pane d’un autre onglet et retire le pane de son onglet', () => {
      const workspace = workspaceWithTabs('A', 1)
      const { tab, first, second } = tabWithSplit()
      workspace.tabs.push(tab)
      const targetPane = activeTab(workspace).active
      loaded([workspace])

      const moved = useSessionStore.getState().movePaneBesidePane(second, targetPane, PaneEdge.Left)

      expect(moved).toBe(true)
      const [targetTab, sourceTab] = session().workspaces[0]!.tabs
      expect(panesOf(targetTab!.tree).map((pane) => pane.id)).toEqual([second, targetPane])
      expect(panesOf(sourceTab!.tree).map((pane) => pane.id)).toEqual([first])
      expect(session().workspaces[0]!.active).toBe(targetTab!.id)
      expect(targetTab!.active).toBe(second)
    })

    it('réorganise les panes d’un même onglet', () => {
      const workspace = workspaceWithTabs('A', 1)
      const { tab, first, second } = tabWithSplit()
      workspace.tabs = [tab]
      workspace.active = tab.id
      loaded([workspace])

      useSessionStore.getState().movePaneBesidePane(second, first, PaneEdge.Top)

      const tree = session().workspaces[0]!.tabs[0]!.tree
      expect(isLeaf(tree)).toBe(false)
      expect(panesOf(tree).map((pane) => pane.id)).toEqual([second, first])
    })

    it('supprime l’onglet source quand son dernier pane part', () => {
      const workspace = workspaceWithTabs('A', 2)
      const [target, source] = workspace.tabs
      loaded([workspace])

      useSessionStore.getState().movePaneBesidePane(source!.active, target!.active, PaneEdge.Right)

      expect(session().workspaces[0]!.tabs).toHaveLength(1)
      expect(panesOf(session().workspaces[0]!.tabs[0]!.tree)).toHaveLength(2)
    })

    it('refuse un déplacement qui dépasse la profondeur maximale', () => {
      const workspace = workspaceWithTabs('A', 1)
      const target = workspace.tabs[0]!
      let anchor = target.active
      for (let depth = 0; depth < SPLIT_DEPTH_MAX; depth++) {
        const fresh = createPane('/tmp/x', 'zsh')
        target.tree = splitLeaf(target.tree, anchor, SplitAxis.Horizontal, fresh)
        anchor = fresh.id
      }
      const { tab, second } = tabWithSplit()
      workspace.tabs.push(tab)
      loaded([workspace])

      const moved = useSessionStore.getState().movePaneBesidePane(second, anchor, PaneEdge.Right)

      expect(moved).toBe(false)
      expect(panesOf(session().workspaces[0]!.tabs[1]!.tree)).toHaveLength(2)
    })

    it('crée un onglet à l’emplacement visé avec le pane détaché', () => {
      const workspace = workspaceWithTabs('A', 2)
      const { tab, second } = tabWithSplit()
      workspace.tabs.push(tab)
      const before = workspace.tabs[1]!.id
      loaded([workspace])

      const moved = useSessionStore.getState().movePaneToTabSlot(second, workspace.id, before)

      expect(moved).toBe(true)
      const tabs = session().workspaces[0]!.tabs
      expect(tabs).toHaveLength(4)
      expect(tabs[1]!.active).toBe(second)
      expect(tabs[2]!.id).toBe(before)
      expect(session().workspaces[0]!.active).toBe(tabs[1]!.id)
    })

    it('ne détache pas le pane unique d’un onglet', () => {
      const workspace = workspaceWithTabs('A', 2)
      loaded([workspace])

      const moved = useSessionStore.getState().movePaneToTabSlot(workspace.tabs[0]!.active, workspace.id, workspace.tabs[1]!.id)

      expect(moved).toBe(false)
    })
  })
})
