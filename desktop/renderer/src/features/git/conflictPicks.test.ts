import { describe, expect, it } from 'vitest'
import { GitMergeChunkKind } from '../../bridge/gitMessages'
import { ConflictSide, type ConflictChunk } from './conflictLayout'
import { blockCheck, isLinePicked, pickedLines, PickCheck, samePicks, setBlock, sideCheck, toggleBlock, toggleLines, type ConflictPick } from './conflictPicks'

const chunk: ConflictChunk = { kind: GitMergeChunkKind.Conflict, ours: ['o1', 'o2', 'o3'], theirs: ['t1', 't2'], conflict: 0 }
const ours = (lines: number[]): ConflictPick => ({ side: ConflictSide.Ours, lines })
const theirs = (lines: number[]): ConflictPick => ({ side: ConflictSide.Theirs, lines })

describe('conflictPicks', () => {
  it('assemble les lignes choisies dans l’ordre des choix', () => {
    expect(pickedLines(chunk, [theirs([1]), ours([0, 2])])).toEqual(['t2', 'o1', 'o3'])
    expect(pickedLines(chunk, [])).toEqual([])
  })

  it('indique si une ligne est choisie', () => {
    expect(isLinePicked([ours([1])], ConflictSide.Ours, 1)).toBe(true)
    expect(isLinePicked([ours([1])], ConflictSide.Ours, 0)).toBe(false)
    expect(isLinePicked([ours([1])], ConflictSide.Theirs, 1)).toBe(false)
  })

  it('calcule l’état de la case d’un bloc', () => {
    expect(blockCheck(chunk, [], ConflictSide.Ours)).toBe(PickCheck.Unchecked)
    expect(blockCheck(chunk, [ours([0])], ConflictSide.Ours)).toBe(PickCheck.Mixed)
    expect(blockCheck(chunk, [ours([0, 1, 2])], ConflictSide.Ours)).toBe(PickCheck.Checked)
    expect(blockCheck(chunk, [ours([0, 1, 2])], ConflictSide.Theirs)).toBe(PickCheck.Unchecked)
  })

  it('bascule tout un bloc', () => {
    const checked = toggleBlock(chunk, [], ConflictSide.Theirs)
    expect(checked).toEqual([theirs([0, 1])])
    expect(toggleBlock(chunk, checked, ConflictSide.Theirs)).toEqual([])
    expect(toggleBlock(chunk, [ours([0])], ConflictSide.Ours)).toEqual([ours([0, 1, 2])])
  })

  it('bascule des lignes en conservant l’ordre et sans doublon', () => {
    expect(toggleLines([], ConflictSide.Ours, [2, 0])).toEqual([ours([0, 2])])
    expect(toggleLines([ours([0, 2])], ConflictSide.Ours, [1, 2])).toEqual([ours([0, 1, 2])])
    expect(toggleLines([ours([0, 1, 2])], ConflictSide.Ours, [1])).toEqual([ours([0, 2])])
  })

  it('retire le côté quand la dernière ligne est décochée', () => {
    expect(toggleLines([ours([1]), theirs([0])], ConflictSide.Ours, [1])).toEqual([theirs([0])])
  })

  it('ajoute un second côté sans toucher au premier', () => {
    expect(toggleLines([ours([0])], ConflictSide.Theirs, [1])).toEqual([ours([0]), theirs([1])])
  })

  it('coche ou décoche un côté entier', () => {
    expect(setBlock(chunk, [], ConflictSide.Ours, true)).toEqual([ours([0, 1, 2])])
    expect(setBlock(chunk, [ours([0, 1, 2]), theirs([0])], ConflictSide.Ours, false)).toEqual([theirs([0])])
  })

  it('agrège l’état des cases d’un côté', () => {
    expect(sideCheck([])).toBe(PickCheck.Unchecked)
    expect(sideCheck([PickCheck.Checked, PickCheck.Checked])).toBe(PickCheck.Checked)
    expect(sideCheck([PickCheck.Unchecked, PickCheck.Unchecked])).toBe(PickCheck.Unchecked)
    expect(sideCheck([PickCheck.Checked, PickCheck.Unchecked])).toBe(PickCheck.Mixed)
    expect(sideCheck([PickCheck.Mixed])).toBe(PickCheck.Mixed)
  })

  it('compare deux listes de choix', () => {
    expect(samePicks([], [])).toBe(true)
    expect(samePicks([ours([0, 1])], [ours([0, 1])])).toBe(true)
    expect(samePicks([ours([0, 1])], [ours([0])])).toBe(false)
    expect(samePicks([ours([0])], [theirs([0])])).toBe(false)
    expect(samePicks([ours([0])], [])).toBe(false)
  })
})
