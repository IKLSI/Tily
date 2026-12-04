import { describe, expect, it } from 'vitest'
import type { GitContext } from '../../bridge/messages'
import type { Session } from '../../model/session'
import { filterWorkspaceTree, firstFilterTarget, isFilterActive } from './workspaceFilter'

const leaf = (id: string, path: string) => ({ pane: { id, path, shell: 'zsh' } })

const sessionOf = (): Session =>
  ({
    sidebar: 260,
    active: 'w1',
    groups: [{ id: 'g1', name: 'Clients' }],
    workspaces: [
      {
        id: 'w1',
        name: 'Alpha',
        note: 'livraison vendredi',
        active: 't1',
        tabs: [
          { id: 't1', name: 'serveur', active: 'p1', tree: leaf('p1', '/Users/a/Developer/alpha') },
          { id: 't2', name: 'tests', active: 'p2', tree: leaf('p2', '/Users/a/Developer/alpha') },
        ],
      },
      {
        id: 'w2',
        name: 'Beta',
        group: 'g1',
        active: 't3',
        tabs: [{ id: 't3', name: 'deploiement', active: 'p3', tree: leaf('p3', '/Users/a/Developer/beta') }],
      },
    ],
  }) as unknown as Session

const NO_CONTEXTS: Record<string, GitContext> = {}

describe('workspaceFilter', () => {
  it('isFilterActive ignore le texte vide', () => {
    expect(isFilterActive(null)).toBe(false)
    expect(isFilterActive('  ')).toBe(false)
    expect(isFilterActive('a')).toBe(true)
  })

  it('un workspace trouvé montre tous ses onglets', () => {
    const filter = filterWorkspaceTree(sessionOf(), 'alpha', NO_CONTEXTS)

    expect([...filter.shownWorkspaces]).toEqual(['w1'])
    expect([...filter.shownTabs].sort()).toEqual(['t1', 't2'])
    expect(filter.context.size).toBe(0)
  })

  it('un onglet trouvé garde son workspace en contexte', () => {
    const filter = filterWorkspaceTree(sessionOf(), 'deploiement', NO_CONTEXTS)

    expect([...filter.shownWorkspaces]).toEqual(['w2'])
    expect([...filter.shownTabs]).toEqual(['t3'])
    expect([...filter.context]).toEqual(['g1', 'w2'])
  })

  it('cherche dans le texte de la note', () => {
    const filter = filterWorkspaceTree(sessionOf(), 'vendredi', NO_CONTEXTS)

    expect([...filter.shownWorkspaces]).toEqual(['w1'])
  })

  it('cherche dans la branche Git du pane', () => {
    const contexts: Record<string, GitContext> = { p3: { isRepository: true, branch: 'feature/paiement', detachedHead: false } }

    const filter = filterWorkspaceTree(sessionOf(), 'paiement', contexts)

    expect([...filter.shownTabs]).toEqual(['t3'])
  })

  it('ne montre rien quand rien ne correspond', () => {
    const filter = filterWorkspaceTree(sessionOf(), 'zzzzzz', NO_CONTEXTS)

    expect(filter.shownWorkspaces.size).toBe(0)
    expect(firstFilterTarget(sessionOf(), filter)).toBeNull()
  })

  it('le premier résultat suit l’ordre du panneau', () => {
    const session = sessionOf()

    expect(firstFilterTarget(session, filterWorkspaceTree(session, 'alpha', NO_CONTEXTS))).toEqual({ workspaceId: 'w1' })
    expect(firstFilterTarget(session, filterWorkspaceTree(session, 'tests', NO_CONTEXTS))).toEqual({ workspaceId: 'w1', tabId: 't2' })
  })

  it('un groupe trouvé montre ses workspaces et tous leurs onglets', () => {
    const filter = filterWorkspaceTree(sessionOf(), 'clients', NO_CONTEXTS)

    expect([...filter.shownGroups]).toEqual(['g1'])
    expect([...filter.shownWorkspaces]).toEqual(['w2'])
    expect([...filter.shownTabs]).toEqual(['t3'])
    expect(filter.context.size).toBe(0)
  })

  it('un onglet trouvé garde son groupe en contexte', () => {
    const filter = filterWorkspaceTree(sessionOf(), 'deploiement', NO_CONTEXTS)

    expect(filter.context.has('g1')).toBe(true)
    expect(filter.context.has('w2')).toBe(true)
  })

  it('le premier résultat d’un groupe est son premier workspace', () => {
    const session = sessionOf()

    expect(firstFilterTarget(session, filterWorkspaceTree(session, 'clients', NO_CONTEXTS))).toEqual({ workspaceId: 'w2' })
  })
})
