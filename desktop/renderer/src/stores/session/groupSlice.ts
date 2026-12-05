import { createGroupWithIn, dissolveGroupIn, joinGroupIn, leaveGroupIn, moveGroupBeforeIn, moveGroupIn, moveWorkspaceToIn, setAllGroupsCollapsedIn } from '../../features/workspaces/workspaceGroupMutations'
import { CLOSED_TABS_MAX, GROUP_NAME_MAX_CHARS } from '../../model/session'
import { findGroup } from '../../model/workspaceGroups'
import { closedTabOf, mutateContent, mutateSession } from './helpers'
import type { GroupSlice, SessionSlice } from './types'

export const createGroupSlice: SessionSlice<GroupSlice> = (set) => ({
  createGroupWith: (workspaceId) => {
    let groupId: string | undefined
    set((state) => ({ session: mutateSession(state.session, (draft) => void (groupId = createGroupWithIn(draft, workspaceId))) }))
    return groupId
  },

  renameGroup: (groupId, name) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const group = findGroup(draft, groupId)
        const trimmed = name.trim().slice(0, GROUP_NAME_MAX_CHARS)
        if (group && trimmed.length > 0) {
          group.name = trimmed
        }
      }),
    })),

  setGroupColor: (groupId, color) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const group = findGroup(draft, groupId)
        if (group) {
          group.color = color
        }
      }),
    })),

  toggleGroup: (groupId) =>
    set((state) => ({
      session: mutateContent(state.session, (draft) => {
        const group = findGroup(draft, groupId)
        if (group) {
          group.collapsed = group.collapsed ? undefined : true
        }
      }),
    })),

  setAllGroupsCollapsed: (collapsed) => set((state) => ({ session: mutateContent(state.session, (draft) => setAllGroupsCollapsedIn(draft, collapsed)) })),

  joinGroup: (workspaceId, groupId) => set((state) => ({ session: mutateSession(state.session, (draft) => joinGroupIn(draft, workspaceId, groupId)) })),

  leaveGroup: (workspaceId) => set((state) => ({ session: mutateSession(state.session, (draft) => leaveGroupIn(draft, workspaceId)) })),

  closeGroup: (groupId) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const members = draft.workspaces.filter((workspace) => workspace.group === groupId)
        if (members.length === 0) {
          return
        }
        const entries = members.flatMap((workspace) => workspace.tabs.map((tab, position) => closedTabOf(draft, workspace, tab, 0, position === workspace.tabs.length - 1)))
        draft.closed = [...draft.closed, ...entries].slice(-CLOSED_TABS_MAX)
        draft.workspaces = draft.workspaces.filter((workspace) => workspace.group !== groupId)
        if (!draft.workspaces.some((workspace) => workspace.id === draft.active)) {
          draft.active = draft.workspaces[0]?.id ?? ''
        }
      }),
    })),

  dissolveGroup: (groupId) => set((state) => ({ session: mutateSession(state.session, (draft) => dissolveGroupIn(draft, groupId)) })),

  moveGroup: (groupId, offset) => set((state) => ({ session: mutateSession(state.session, (draft) => moveGroupIn(draft, groupId, offset)) })),

  moveGroupBefore: (groupId, beforeWorkspaceId) => set((state) => ({ session: mutateSession(state.session, (draft) => moveGroupBeforeIn(draft, groupId, beforeWorkspaceId)) })),

  moveWorkspaceTo: (workspaceId, beforeWorkspaceId, groupId) => set((state) => ({ session: mutateSession(state.session, (draft) => moveWorkspaceToIn(draft, workspaceId, beforeWorkspaceId, groupId)) })),
})

