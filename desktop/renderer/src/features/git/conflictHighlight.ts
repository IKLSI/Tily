import { StateEffect, type Range } from '@codemirror/state'
import { Decoration, ViewPlugin, type DecorationSet, type EditorView, type ViewUpdate } from '@codemirror/view'
import { highlightText } from '../preview/syntaxHighlight'
import { diffLanguageOf } from './gitDiffSyntax'

const REFRESH_DELAY_MS = 150
const HTML_TOKENS = /<span class="([^"]*)">|<\/span>|&(?:amp|lt|gt|quot|#x27);|[^<&]+/g

const refreshEffect = StateEffect.define<null>()

const marksOf = (html: string): DecorationSet => {
  const ranges: Range<Decoration>[] = []
  const open: { className: string; from: number }[] = []
  let position = 0
  for (const [token, className] of html.matchAll(HTML_TOKENS)) {
    if (className !== undefined) {
      open.push({ className, from: position })
    } else if (token === '</span>') {
      const span = open.pop()
      if (span && span.from < position) {
        ranges.push(Decoration.mark({ class: span.className }).range(span.from, position))
      }
    } else {
      position += token.startsWith('&') ? 1 : token.length
    }
  }
  return Decoration.set(ranges, true)
}

export const conflictHighlight = (path: string) => {
  const language = diffLanguageOf(path) ?? undefined
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet = Decoration.none
      timer = 0

      constructor(readonly view: EditorView) {
        this.compute()
      }

      update(update: ViewUpdate) {
        if (update.docChanged) {
          this.decorations = this.decorations.map(update.changes)
          window.clearTimeout(this.timer)
          this.timer = window.setTimeout(() => this.refresh(), REFRESH_DELAY_MS)
        }
      }

      compute() {
        const html = highlightText(this.view.state.doc.toString(), language)
        this.decorations = html === null ? Decoration.none : marksOf(html)
      }

      refresh() {
        this.compute()
        this.view.dispatch({ effects: refreshEffect.of(null) })
      }

      destroy() {
        window.clearTimeout(this.timer)
      }
    },
    { decorations: (plugin) => plugin.decorations },
  )
}
