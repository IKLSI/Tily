import { create } from 'zustand'
import type { ProjectMatch } from '../../bridge/messages'
import { DEFAULT_SEARCH_OPTIONS, type SearchOption, type SearchOptions } from '../../model/textSearch'

interface ContentSearchResult {
  root: string
  matches: ProjectMatch[]
  truncated: boolean
  error: string | null
}

interface ContentSearchState {
  folder: string | null
  query: string
  options: SearchOptions
  request: number
  result: ContentSearchResult | null
  open: (folder: string) => void
  close: () => void
  setQuery: (query: string) => void
  toggleOption: (option: SearchOption) => void
  begin: () => number
  receive: (request: number, result: ContentSearchResult) => void
}

export const useContentSearchStore = create<ContentSearchState>()((set, get) => ({
  folder: null,
  query: '',
  options: DEFAULT_SEARCH_OPTIONS,
  request: 0,
  result: null,
  open: (folder) => set({ folder, result: null }),
  close: () => set({ folder: null, result: null }),
  setQuery: (query) => set({ query }),
  toggleOption: (option) => set({ options: { ...get().options, [option]: !get().options[option] } }),
  begin: () => {
    const request = get().request + 1
    set({ request })
    return request
  },
  receive: (request, result) => {
    if (get().request === request && get().folder !== null) {
      set({ result })
    }
  },
}))

export const contentSearchOpen = (): boolean => useContentSearchStore.getState().folder !== null
