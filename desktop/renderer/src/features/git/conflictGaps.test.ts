import { Text } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { alignmentDecorations, HEADER_HEIGHT, LINE_HEIGHT, lineCounts } from './conflictGaps'

const handlers = { toggleBlock: () => undefined }

const collect = (set: ReturnType<typeof alignmentDecorations>) => {
  const found: { from: number; widget: boolean; className?: string; height?: number }[] = []
  const cursor = set.iter()
  while (cursor.value) {
    const spec = cursor.value.spec as { widget?: { estimatedHeight: number }; class?: string }
    found.push({ from: cursor.from, widget: spec.widget !== undefined, className: spec.class, height: spec.widget?.estimatedHeight })
    cursor.next()
  }
  return found
}

describe('conflictGaps', () => {
  it('compte les lignes de chaque bloc', () => {
    const doc = Text.of(['a', 'b', 'c', 'd', ''])
    expect(lineCounts(doc, [0, 4, 8, 8])).toEqual([2, 2, 0])
  })

  it('compte zéro ligne pour un document vide', () => {
    expect(lineCounts(Text.of(['']), [0, 0])).toEqual([0])
  })

  it('ajoute un en-tête en tête de bloc et un remplissage pour égaliser les hauteurs', () => {
    const doc = Text.of(['a', 'b', ''])
    const set = alignmentDecorations(
      doc,
      { bounds: [0, 4, 4], counts: [2, 0], targets: [3, 0], headerOf: (index) => (index === 0 ? { conflict: 0, total: 1, resolved: false, side: null, check: 'unchecked' as never } : null), lineClassOf: () => null },
      handlers,
    )
    const widgets = collect(set).filter((entry) => entry.widget)
    expect(widgets.map((entry) => entry.from)).toEqual([0, 4])
    expect(widgets[0]!.height).toBe(HEADER_HEIGHT)
    expect(widgets[1]!.height).toBe(LINE_HEIGHT)
  })

  it('classe les lignes des blocs non vides', () => {
    const doc = Text.of(['a', 'b', 'c', ''])
    const set = alignmentDecorations(doc, { bounds: [0, 4, 6], counts: [2, 1], targets: [2, 1], headerOf: () => null, lineClassOf: (index, line) => (index === 0 && line === 1 ? 'x' : null) }, handlers)
    expect(collect(set)).toEqual([{ from: 2, widget: false, className: 'x', height: undefined }])
  })

  it('ne fait pas dépasser le remplissage de fin de document', () => {
    const doc = Text.of(['a'])
    const set = alignmentDecorations(doc, { bounds: [0, 5], counts: [0], targets: [1], headerOf: () => null, lineClassOf: () => null }, handlers)
    expect(collect(set).map((entry) => entry.from)).toEqual([1])
  })
})
