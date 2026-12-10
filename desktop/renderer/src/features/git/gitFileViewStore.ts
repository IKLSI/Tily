import { create } from 'zustand'

export enum GitFileView {
  List = 'list',
  Tree = 'tree'
}

interface GitFileViewStore {
  view: GitFileView
  setView: (view: GitFileView) => void
}

export const useGitFileViewStore = create<GitFileViewStore>((set) => ({ view: GitFileView.List, setView: (view) => set({ view }) }))
