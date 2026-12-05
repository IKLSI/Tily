import { createWorkspace, findWorkspace, NOTE_MAX_CHARS } from '../../model/session'
import { joinGroupIn, moveWorkspaceIn } from '../../features/workspaces/workspaceGroupMutations'
import { mutateContent, mutateSession } from './helpers'
import type { SessionSlice, WorkspaceSlice } from './types'

export const createWorkspaceSlice: SessionSlice<WorkspaceSlice> = (set) => ({
  toggleWorkspace: (workspaceId) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const workspace = draft.workspaces.find((candidate) => candidate.id === workspaceId)
        if (workspace) {
          workspace.expanded = !(workspace.expanded ?? workspace.id === draft.active)
        }
      }),
    })),

  collapseOtherWorkspaces: (workspaceId) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        for (const workspace of draft.workspaces) {
          if (workspace.id !== workspaceId && (workspace.expanded ?? workspace.id === draft.active)) {
            workspace.expanded = false
          }
        }
      }),
    })),

  newWorkspace: (name, path, shell, groupId) => {
    const workspace = createWorkspace(name, path, shell)
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        draft.workspaces.push(workspace)
        draft.active = workspace.id
        if (groupId) {
          joinGroupIn(draft, workspace.id, groupId)
        }
      }),
    }))
    return workspace.id
  },

  renameWorkspace: (workspaceId, name) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const workspace = findWorkspace(draft, workspaceId)
        const trimmed = name.trim()
        if (workspace && trimmed.length > 0) {
          workspace.name = trimmed
        }
      }),
    })),

  setWorkspaceNote: (workspaceId, note) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const workspace = findWorkspace(draft, workspaceId)
        if (workspace) {
          workspace.note = note.slice(0, NOTE_MAX_CHARS) || undefined
        }
      }),
    })),

  setWorkspaceColor: (workspaceId, color) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const workspace = findWorkspace(draft, workspaceId)
        if (workspace) {
          workspace.color = color
        }
      }),
    })),

  moveWorkspace: (workspaceId, offset) => set((state) => ({ session: mutateSession(state.session, (draft) => moveWorkspaceIn(draft, workspaceId, offset)) })),
})
