import { describe, expect, it } from 'vitest'
import { GitChangeKind } from '../../bridge/gitMessages'
import type { GitPathMark } from '../../bridge/messages'
import { reuseMarks } from './gitMarks'

const markOf = (path: string, kind = GitChangeKind.Modified, conflicted = false): GitPathMark => ({ path, kind, conflicted })

const mapOf = (...marks: GitPathMark[]): Map<string, GitPathMark> => new Map(marks.map((mark) => [mark.path, mark]))

describe('reuseMarks', () => {
  it('garde la même Map quand aucune marque ne change', () => {
    const previous = mapOf(markOf('/p/a.ts'), markOf('/p/b.ts', GitChangeKind.Untracked))

    const reused = reuseMarks(previous, mapOf(markOf('/p/a.ts'), markOf('/p/b.ts', GitChangeKind.Untracked)))

    expect(reused).toBe(previous)
  })

  it('réutilise les marques identiques et prend les nouvelles', () => {
    const kept = markOf('/p/a.ts')
    const previous = mapOf(kept, markOf('/p/b.ts'))

    const reused = reuseMarks(previous, mapOf(markOf('/p/a.ts'), markOf('/p/b.ts', GitChangeKind.Deleted)))

    expect(reused).not.toBe(previous)
    expect(reused.get('/p/a.ts')).toBe(kept)
    expect(reused.get('/p/b.ts')?.kind).toBe(GitChangeKind.Deleted)
  })

  it('rend une nouvelle Map quand une marque disparaît', () => {
    const previous = mapOf(markOf('/p/a.ts'), markOf('/p/b.ts'))

    const reused = reuseMarks(previous, mapOf(markOf('/p/a.ts')))

    expect(reused).not.toBe(previous)
    expect([...reused.keys()]).toEqual(['/p/a.ts'])
  })

  it('voit un conflit apparu sur une marque du même genre', () => {
    const previous = mapOf(markOf('/p/a.ts'))

    const reused = reuseMarks(previous, mapOf(markOf('/p/a.ts', GitChangeKind.Modified, true)))

    expect(reused.get('/p/a.ts')?.conflicted).toBe(true)
  })
})
