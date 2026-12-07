import { beforeEach, describe, expect, it } from 'vitest'
import { useSessionStore } from './sessionStore'
import { loaded, session, workspaceWithTabs } from './sessionTestSupport'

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
})
