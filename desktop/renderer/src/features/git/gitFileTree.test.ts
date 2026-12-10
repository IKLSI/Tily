import { describe, expect, it } from 'vitest'
import { GitChangeKind, type GitFileChange } from '../../bridge/gitMessages'
import { FileTreeRowKind, fileTotals, fileTreeRows } from './gitFileTree'

const change = (path: string, added?: number, deleted?: number): GitFileChange => ({ path, kind: GitChangeKind.Modified, added, deleted })

describe('fileTreeRows', () => {
  it('groups files under folders and compacts single-child chains', () => {
    const rows = fileTreeRows([change('src/app/a.ts'), change('src/app/b.ts'), change('README.md')])
    expect(rows.map((row) => [row.kind, row.depth, row.kind === FileTreeRowKind.Folder ? row.name : row.change.path])).toEqual([
      [FileTreeRowKind.Folder, 0, 'src/app'],
      [FileTreeRowKind.File, 1, 'src/app/a.ts'],
      [FileTreeRowKind.File, 1, 'src/app/b.ts'],
      [FileTreeRowKind.File, 0, 'README.md']
    ])
  })
})

describe('fileTotals', () => {
  it('sums counted lines and ignores binary files', () => {
    expect(fileTotals([change('a', 3, 1), change('b'), change('c', 2, 0)])).toEqual({ added: 5, deleted: 1 })
  })
})
