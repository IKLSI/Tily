import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SearchOption } from '../../model/textSearch'
import { changeContentSearchQuery, openContentMatch, receiveContentSearch, toggleContentSearchOption } from './contentSearchActions'
import { useContentSearchStore } from './contentSearchStore'

const sent = vi.hoisted(() => [] as Record<string, unknown>[])

vi.mock('../../bridge/bridge', () => ({ bridge: { available: true, send: (message: Record<string, unknown>) => sent.push(message) } }))
vi.mock('./fileExplorerActions', () => ({ focusActivePane: vi.fn() }))
vi.mock('../../stores/sessionSelectors', () => ({ currentTab: () => undefined }))

const DEBOUNCE_MS = 250
const FOLDER = '/projet'

const result = (request: number, path: string) => ({
  type: 'files.grepResult' as const,
  request,
  path: FOLDER,
  root: FOLDER,
  matches: [{ path, line: 3, column: 5, text: 'texte' }],
  truncated: false,
})

describe('recherche de contenu du projet', () => {
  beforeEach(() => {
    sent.length = 0
    vi.useFakeTimers()
    useContentSearchStore.setState({ folder: FOLDER, query: '', request: 0, result: null })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('n’envoie qu’une recherche avec la dernière saisie après le délai', () => {
    changeContentSearchQuery('ab')
    changeContentSearchQuery('abc')
    vi.advanceTimersByTime(DEBOUNCE_MS)

    expect(sent).toEqual([{ type: 'files.grep', request: 1, path: FOLDER, query: 'abc', caseSensitive: false, wholeWord: false, regex: false }])
  })

  it('envoie les options activées', () => {
    changeContentSearchQuery('abc')
    toggleContentSearchOption(SearchOption.Regex)
    vi.advanceTimersByTime(DEBOUNCE_MS)

    expect(sent).toEqual([expect.objectContaining({ query: 'abc', regex: true, caseSensitive: false })])
  })

  it('n’envoie rien et vide les résultats quand la saisie est vide', () => {
    useContentSearchStore.setState({ result: { root: FOLDER, matches: [], truncated: false, error: null } })
    changeContentSearchQuery('')
    vi.advanceTimersByTime(DEBOUNCE_MS)

    expect(sent).toEqual([])
    expect(useContentSearchStore.getState().result).toBeNull()
  })

  it('ignore la réponse d’une recherche remplacée', () => {
    changeContentSearchQuery('a')
    vi.advanceTimersByTime(DEBOUNCE_MS)
    changeContentSearchQuery('ab')
    vi.advanceTimersByTime(DEBOUNCE_MS)

    receiveContentSearch(result(1, 'ancien.ts'))
    expect(useContentSearchStore.getState().result).toBeNull()

    receiveContentSearch(result(2, 'récent.ts'))
    expect(useContentSearchStore.getState().result?.matches[0]?.path).toBe('récent.ts')
  })

  it('ouvre un résultat dans l’éditeur à sa ligne et ferme le dialogue', () => {
    openContentMatch(FOLDER, 'src/a.ts', 3, 5)

    expect(sent).toEqual([{ type: 'files.openAt', path: '/projet/src/a.ts', cwd: FOLDER, line: 3, column: 5 }])
    expect(useContentSearchStore.getState().folder).toBeNull()
  })
})
