import { mergedNote, tabAt, type Session, type Tab, type Workspace } from '../model/session'

export const appendTab = (workspace: Workspace, tab: Tab): void => {
  workspace.tabs.push(tab)
  workspace.active = tab.id
}

export const insertTabAt = (workspace: Workspace, tab: Tab, beforeTabId?: string): void => {
  const index = beforeTabId ? workspace.tabs.findIndex((candidate) => candidate.id === beforeTabId) : -1
  workspace.tabs.splice(index < 0 ? workspace.tabs.length : index, 0, tab)
  workspace.active = tab.id
}

export const shiftTabIn = (workspace: Workspace, index: number, offset: number): void => {
  const destination = index + offset
  if (index >= 0 && destination >= 0 && destination < workspace.tabs.length) {
    workspace.tabs.splice(destination, 0, ...workspace.tabs.splice(index, 1))
  }
}

export const removeTabAt = (draft: Session, workspace: Workspace, index: number, noteHeir?: Workspace): void => {
  const [removed] = workspace.tabs.splice(index, 1)
  if (workspace.tabs.length === 0) {
    if (noteHeir && workspace.note) {
      noteHeir.note = mergedNote(noteHeir.note, workspace.name, workspace.note)
    }
    draft.workspaces = draft.workspaces.filter((candidate) => candidate.id !== workspace.id)
    if (draft.active === workspace.id) {
      draft.active = draft.workspaces[0]?.id ?? ''
    }
  } else if (workspace.active === removed?.id) {
    workspace.active = tabAt(workspace, Math.min(index, workspace.tabs.length - 1)).id
  }
}
