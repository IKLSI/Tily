import { EditorState } from '@codemirror/state'
import { describe, expect, it } from 'vitest'
import { GitConflictKind, GitConflictView, GitMergeChunkKind, type GitConflictFile } from '../../bridge/gitMessages'
import { conflictLayout, ConflictSide } from './conflictLayout'
import { pickBlocks, resultBlocksField, unresolvedCount } from './conflictResult'

const file = {
  path: 'a.txt',
  kind: GitConflictKind.BothModified,
  view: GitConflictView.Text,
  sides: { ours: 'main' },
  oursExists: true,
  theirsExists: true,
  finalNewline: true,
  chunks: [
    { kind: GitMergeChunkKind.Common, ours: ['début'], theirs: ['début'], result: ['début'] },
    { kind: GitMergeChunkKind.Conflict, ours: ['a1', 'a2'], theirs: ['b1'], result: [] },
    { kind: GitMergeChunkKind.Common, ours: ['milieu'], theirs: ['milieu'], result: ['milieu'] },
    { kind: GitMergeChunkKind.Conflict, ours: ['c1'], theirs: ['d1'], result: [] },
  ],
} as unknown as GitConflictFile

const setup = () => {
  const layout = conflictLayout(file)
  const field = resultBlocksField(layout.chunks, layout.resultBounds)
  return { layout, field, state: EditorState.create({ doc: layout.resultText, extensions: [field] }) }
}

describe('conflictResult', () => {
  it('démarre avec les blocs communs résolus et les conflits à résoudre', () => {
    const { state, field } = setup()
    expect(state.field(field).resolved).toEqual([true, false, true, false])
    expect(unresolvedCount(state.field(field))).toBe(2)
  })

  it('refuse un choix identique ou sur un bloc commun', () => {
    const { state, field, layout } = setup()
    expect(pickBlocks(state, field, layout.chunks, [])).toBeNull()
    expect(pickBlocks(state, field, layout.chunks, [{ index: 1, picks: [] }])).toBeNull()
    expect(pickBlocks(state, field, layout.chunks, [{ index: 0, picks: [{ side: ConflictSide.Ours, lines: [0] }] }])).toBeNull()
  })

  it('insère les lignes choisies et marque le bloc résolu', () => {
    const { state, field, layout } = setup()
    const spec = pickBlocks(state, field, layout.chunks, [{ index: 1, picks: [{ side: ConflictSide.Theirs, lines: [0] }, { side: ConflictSide.Ours, lines: [1] }] }])
    expect(spec).not.toBeNull()
    const next = state.update(spec!).state
    expect(next.doc.toString()).toBe('début\nb1\na2\nmilieu\n')
    expect(next.field(field).resolved).toEqual([true, true, true, false])
    expect(unresolvedCount(next.field(field))).toBe(1)
  })

  it('applique plusieurs choix à la fois et recalcule les bornes', () => {
    const { state, field, layout } = setup()
    const spec = pickBlocks(state, field, layout.chunks, [
      { index: 1, picks: [{ side: ConflictSide.Ours, lines: [0, 1] }] },
      { index: 3, picks: [{ side: ConflictSide.Theirs, lines: [0] }] },
    ])
    const next = state.update(spec!).state
    expect(next.doc.toString()).toBe('début\na1\na2\nmilieu\nd1\n')
    const { bounds } = next.field(field)
    expect(next.doc.sliceString(bounds[3]!, bounds[4]!)).toBe('d1\n')
    expect(unresolvedCount(next.field(field))).toBe(0)
  })

  it('redevient non résolu quand tous les choix d’un bloc sont retirés', () => {
    const { state, field, layout } = setup()
    const picked = state.update(pickBlocks(state, field, layout.chunks, [{ index: 1, picks: [{ side: ConflictSide.Ours, lines: [0] }] }])!).state
    const cleared = picked.update(pickBlocks(picked, field, layout.chunks, [{ index: 1, picks: [] }])!).state
    expect(cleared.field(field).resolved[1]).toBe(false)
    expect(cleared.doc.toString()).toBe('début\nmilieu\n')
  })

  it('marque résolu un bloc modifié à la main', () => {
    const { state, field } = setup()
    const { bounds } = state.field(field)
    const edited = state.update({ changes: { from: bounds[1]!, insert: 'à la main\n' } }).state
    expect(edited.field(field).resolved).toEqual([true, true, true, false])
  })
})
