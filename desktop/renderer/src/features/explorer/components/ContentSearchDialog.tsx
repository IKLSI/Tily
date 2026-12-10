import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type PointerEvent } from 'react'
import { DialogBackdrop } from '../../../components/DialogBackdrop'
import { keepTabInside } from '../../../components/focusTrap'
import { wrapIndex } from '../../../model/plural'
import { SearchOption } from '../../../model/textSearch'
import { changeContentSearchQuery, closeContentSearch, openContentMatch, toggleContentSearchOption } from '../contentSearchActions'
import { useContentSearchStore } from '../contentSearchStore'

const RESULT_ID_PREFIX = 'content-search-result-'
const HINT = 'Entrée : ouvrir dans l’éditeur · Alt+C : casse · Alt+W : mot entier · Alt+R : expression régulière'
const TRUNCATED = 'Résultats incomplets : précisez la recherche.'

const OPTION_BUTTONS = [
  { option: SearchOption.CaseSensitive, code: 'KeyC', label: 'Aa', tip: 'Respecter la casse' },
  { option: SearchOption.WholeWord, code: 'KeyW', label: 'ab', tip: 'Mot entier' },
  { option: SearchOption.Regex, code: 'KeyR', label: '.*', tip: 'Expression régulière' },
]

const summaryOf = (query: string, loaded: boolean, error: string | null, total: number): string => {
  if (query === '') {
    return HINT
  }
  if (error) {
    return error
  }
  if (!loaded) {
    return 'Recherche…'
  }
  return total === 0 ? 'Aucun résultat' : total === 1 ? '1 résultat' : `${total} résultats`
}

export function ContentSearchDialog() {
  const folder = useContentSearchStore((state) => state.folder)
  return folder === null ? null : <OpenContentSearchDialog />
}

function OpenContentSearchDialog() {
  const query = useContentSearchStore((state) => state.query)
  const options = useContentSearchStore((state) => state.options)
  const result = useContentSearchStore((state) => state.result)
  const [selected, setSelected] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const matches = result?.matches ?? []
  const current = Math.min(selected, Math.max(0, matches.length - 1))

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`#${RESULT_ID_PREFIX}${current}`)?.scrollIntoView({ block: 'nearest' })
  }, [current, result])

  const run = (index: number) => {
    const match = matches[index]
    if (match && result) {
      openContentMatch(result.root, match.path, match.line, match.column)
    }
  }
  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
    changeContentSearchQuery(event.target.value)
    setSelected(0)
  }
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) {
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (matches.length > 0) {
        setSelected(wrapIndex(current + (event.key === 'ArrowDown' ? 1 : -1), matches.length))
      }
    } else if (event.key === 'Enter') {
      event.preventDefault()
      run(current)
    } else if (event.key === 'Escape') {
      event.preventDefault()
      closeContentSearch()
    } else if (event.altKey && !event.ctrlKey && !event.metaKey) {
      const entry = OPTION_BUTTONS.find(({ code }) => code === event.code)
      if (entry) {
        event.preventDefault()
        toggleContentSearchOption(entry.option)
      }
    }
  }
  const handleResultPointerDown = (event: PointerEvent<HTMLButtonElement>) => event.preventDefault()

  return (
    <DialogBackdrop onDismiss={closeContentSearch}>
      <div role="dialog" aria-label="Rechercher dans les fichiers du projet" className="flex max-h-[70vh] w-[720px] max-w-[92vw] flex-col rounded-tily-lg border border-tily-line bg-tily-raised p-2 shadow-tily-dialog" onKeyDown={keepTabInside}>
        <div className="flex items-center gap-1">
          <input
            type="text"
            autoFocus
            spellCheck={false}
            autoComplete="off"
            placeholder="Rechercher dans les fichiers du projet"
            aria-label="Rechercher dans les fichiers du projet"
            value={query}
            className={`min-w-0 flex-1 rounded-tily-sm border bg-tily-paper px-3 py-2 text-tily-base text-tily-ink outline-none placeholder:text-tily-muted ${result?.error ? 'border-tily-warning' : 'border-tily-focus'}`}
            onChange={handleQueryChange}
            onKeyDown={handleKeyDown}
          />
          {OPTION_BUTTONS.map(({ option, label, tip }) => (
            <button
              key={option}
              type="button"
              tabIndex={-1}
              aria-pressed={options[option]}
              data-tip={tip}
              aria-label={tip}
              className={`h-8 min-w-8 cursor-pointer rounded-tily-sm px-1.5 text-tily-sm font-mono ${options[option] ? 'bg-tily-green-soft text-tily-green-deep' : 'text-tily-muted hover:bg-tily-green-hover'}`}
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => toggleContentSearchOption(option)}
            >
              {label}
            </button>
          ))}
        </div>
        <div ref={listRef} role="listbox" aria-label="Résultats" className="mt-2 min-h-0 flex-1 overflow-y-auto">
          {matches.map((match, index) => (
            <div key={`${match.path}:${match.line}:${match.column}`} id={`${RESULT_ID_PREFIX}${index}`} role="option" aria-selected={index === current} className={`rounded-tily-sm ${index === current ? 'bg-tily-green-soft text-tily-green-deep' : 'text-tily-ink'}`} onPointerMove={() => setSelected(index)}>
              <button type="button" tabIndex={-1} className="flex w-full cursor-pointer flex-col gap-0.5 px-3 py-1.5 text-left focus:outline-none" onPointerDown={handleResultPointerDown} onClick={() => run(index)}>
                <span className="truncate font-mono text-tily-sm whitespace-pre">{match.text.trim()}</span>
                <span className="truncate text-tily-xs text-tily-muted">{`${match.path}:${match.line}`}</span>
              </button>
            </div>
          ))}
          {result?.truncated && <p className="px-3 py-2 text-tily-xs text-tily-muted">{TRUNCATED}</p>}
        </div>
        <p role="status" className="mt-2 border-t border-tily-line px-3 pt-2 text-tily-xs text-tily-muted">
          {summaryOf(query, result !== null, result?.error ?? null, matches.length)}
        </p>
      </div>
    </DialogBackdrop>
  )
}
