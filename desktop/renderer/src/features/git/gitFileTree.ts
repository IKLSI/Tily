import type { GitFileChange } from '../../bridge/gitMessages'
import { branchTree, type GitBranchFolder } from './gitBranchTree'

export enum FileTreeRowKind {
  Folder,
  File
}

export type FileTreeRow = { kind: FileTreeRowKind.Folder; key: string; name: string; depth: number } | { kind: FileTreeRowKind.File; key: string; change: GitFileChange; depth: number }

export interface GitFileTotals {
  added: number
  deleted: number
}

const appendFolder = (folder: GitBranchFolder<GitFileChange>, depth: number, rows: FileTreeRow[]) => {
  for (const child of folder.folders) {
    let current = child
    let name = child.name
    while (current.leaves.length === 0 && current.folders.length === 1) {
      current = current.folders[0] as GitBranchFolder<GitFileChange>
      name = `${name}/${current.name}`
    }
    rows.push({ kind: FileTreeRowKind.Folder, key: `folder:${current.path}`, name, depth })
    appendFolder(current, depth + 1, rows)
  }
  for (const leaf of folder.leaves) {
    rows.push({ kind: FileTreeRowKind.File, key: leaf.item.path, change: leaf.item, depth })
  }
}

export const fileTreeRows = (files: GitFileChange[]): FileTreeRow[] => {
  const rows: FileTreeRow[] = []
  appendFolder(branchTree(files, (change) => change.path), 0, rows)
  return rows
}

export const fileTotals = (files: GitFileChange[]): GitFileTotals =>
  files.reduce((totals, change) => ({ added: totals.added + (change.added ?? 0), deleted: totals.deleted + (change.deleted ?? 0) }), { added: 0, deleted: 0 })
