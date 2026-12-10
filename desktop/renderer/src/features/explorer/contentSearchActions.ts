import { bridge } from '../../bridge/bridge'
import type { HostMessageOf } from '../../bridge/messages'
import { activePane } from '../../model/session'
import { SearchOption } from '../../model/textSearch'
import { currentTab } from '../../stores/sessionSelectors'
import { focusActivePane } from './fileExplorerActions'
import { useContentSearchStore } from './contentSearchStore'

const SLASH = '/'
const DEBOUNCE_MS = 250

let timer: ReturnType<typeof setTimeout> | undefined

const sendSearch = (): void => {
  const { folder, query, options, begin } = useContentSearchStore.getState()
  const request = begin()
  if (folder === null || query === '') {
    useContentSearchStore.setState({ result: null })
    return
  }
  bridge.send({
    type: 'files.grep',
    request,
    path: folder,
    query,
    caseSensitive: options[SearchOption.CaseSensitive],
    wholeWord: options[SearchOption.WholeWord],
    regex: options[SearchOption.Regex],
  })
}

const scheduleSearch = (): void => {
  clearTimeout(timer)
  timer = setTimeout(sendSearch, DEBOUNCE_MS)
}

export const openContentSearch = (): void => {
  const tab = currentTab()
  if (tab) {
    useContentSearchStore.getState().open(activePane(tab).path)
  }
}

export const closeContentSearch = (): void => {
  clearTimeout(timer)
  useContentSearchStore.getState().close()
  focusActivePane()
}

export const changeContentSearchQuery = (query: string): void => {
  useContentSearchStore.getState().setQuery(query)
  scheduleSearch()
}

export const toggleContentSearchOption = (option: SearchOption): void => {
  useContentSearchStore.getState().toggleOption(option)
  scheduleSearch()
}

export const openContentMatch = (root: string, relative: string, line: number, column: number): void => {
  clearTimeout(timer)
  useContentSearchStore.getState().close()
  bridge.send({ type: 'files.openAt', path: root.endsWith(SLASH) ? `${root}${relative}` : `${root}${SLASH}${relative}`, cwd: root, line, column })
  focusActivePane()
}

export const receiveContentSearch = (message: HostMessageOf<'files.grepResult'>): void =>
  useContentSearchStore.getState().receive(message.request, { root: message.root, matches: message.matches, truncated: message.truncated, error: message.error ?? null })
