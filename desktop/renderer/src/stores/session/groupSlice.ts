import { createGroupWithIn, dissolveGroupIn, joinGroupIn, leaveGroupIn, moveGroupBeforeIn, moveGroupIn, moveWorkspaceToIn, setAllGroupsCollapsedIn } from '../../features/workspaces/workspaceGroupMutations'
import { findGroup } from '../../model/workspaceGroups'
import { mutateSession } from './helpers'
import type { GroupSlice, SessionSlice } from './types'

const GROUP_NAME_MAX_CHARS = 200

export const createGroupSlice: SessionSlice<GroupSlice> = (set) => ({
  createGroupWith: (workspaceId) => {
    let groupId: string | undefined
    set((state) => ({ session: mutateSession(state.session, (draft) => void (groupId = createGroupWithIn(draft, workspaceId))) }))
    return groupId
  },

  renameGroup: (groupId, name) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const group = findGroup(draft, groupId)
        const trimmed = name.trim().slice(0, GROUP_NAME_MAX_CHARS)
        if (group && trimmed.length > 0) {
          group.name = trimmed
        }
      }),
    })),

  setGroupColor: (groupId, color) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const group = findGroup(draft, groupId)
        if (group) {
          group.color = color
        }
      }),
    })),

  toggleGroup: (groupId) =>
    set((state) => ({
      session: mutateSession(state.session, (draft) => {
        const group = findGroup(draft, groupId)
        if (group) {
          group.collapsed = group.collapsed ? undefined : true
        }
      }),
    })),

  setAllGroupsCollapsed: (collapsed) => set((state) => ({ session: mutateSession(state.session, (draft) => setAllGroupsCollapsedIn(draft, collapsed)) })),

  joinGroup: (workspaceId, groupId) => set((state) => ({ session: mutateSession(state.session, (draft) => joinGroupIn(draft, workspaceId, groupId)) })),

  leaveGroup: (workspaceId) => set((state) => ({ session: mutateSession(state.session, (draft) => leaveGroupIn(draft, workspaceId)) })),

  dissolveGroup: (groupId) => set((state) => ({ session: mutateSession(state.session, (draft) => dissolveGroupIn(draft, groupId)) })),

  moveGroup: (groupId, offset) => set((state) => ({ session: mutateSession(state.session, (draft) => moveGroupIn(draft, groupId, offset)) })),

  moveGroupBefore: (groupId, beforeWorkspaceId) => set((state) => ({ session: mutateSession(state.session, (draft) => moveGroupBeforeIn(draft, groupId, beforeWorkspaceId)) })),

  moveWorkspaceTo: (workspaceId, beforeWorkspaceId, groupId) => set((state) => ({ session: mutateSession(state.session, (draft) => moveWorkspaceToIn(draft, workspaceId, beforeWorkspaceId, groupId)) })),
})

