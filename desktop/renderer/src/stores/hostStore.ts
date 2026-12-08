import { create } from 'zustand'
import type { GitContext, ImportedPreferences, PersistenceSettings, PickedPath, Project, SettingsSnapshot, ShellProfile } from '../bridge/messages'
import { onlyLive } from '../model/paneRecords'

interface HostState {
  connected: boolean
  shells: ShellProfile[]
  home: string
  version: string
  leaderActive: boolean
  projects: Project[]
  projectsRoot: string
  projectsError: string | null
  contexts: Record<string, GitContext>
  persistence: PersistenceSettings
  settingsSnapshot: SettingsSnapshot | null
  pickedPath: PickedPath | null
  setPickedPath: (picked: PickedPath) => void
  importedPreferences: ImportedPreferences | null
  setImportedPreferences: (imported: ImportedPreferences) => void
  applySettings: (snapshot: SettingsSnapshot, shells: ShellProfile[], persistence: PersistenceSettings) => void
  setHello: (version: string, shells: ShellProfile[], home: string, persistence: PersistenceSettings) => void
  setLeaderActive: (active: boolean) => void
  setProjects: (root: string, projects: Project[], error: string | null) => void
  setContext: (paneId: string, context: GitContext) => void
  forgetContexts: (livePaneIds: ReadonlySet<string>) => void
}

export const useHostStore = create<HostState>()((set) => ({
  connected: false,
  shells: [],
  home: '',
  version: '',
  leaderActive: false,
  projects: [],
  projectsRoot: '',
  projectsError: null,
  contexts: {},
  persistence: { textIntervalSeconds: 30, linesPerPane: 1000, maxTextMebibytes: 256 },
  settingsSnapshot: null,
  pickedPath: null,
  setPickedPath: (pickedPath) => set({ pickedPath }),
  importedPreferences: null,
  setImportedPreferences: (importedPreferences) => set({ importedPreferences }),
  applySettings: (settingsSnapshot, shells, persistence) => set({ settingsSnapshot, shells, persistence }),
  setHello: (version, shells, home, persistence) => set({ connected: true, version, shells, home, persistence }),
  setLeaderActive: (leaderActive) => set({ leaderActive }),
  setProjects: (projectsRoot, projects, projectsError) => set({ projectsRoot, projects, projectsError }),
  setContext: (paneId, context) =>
    set((state) => {
      const known = state.contexts[paneId]
      const unchanged = known?.isRepository === context.isRepository && known.branch === context.branch && known.detachedHead === context.detachedHead && known.worktreeRoot === context.worktreeRoot
      return unchanged ? state : { contexts: { ...state.contexts, [paneId]: context } }
    }),
  forgetContexts: (livePaneIds) =>
    set((state) => {
      const contexts = onlyLive(state.contexts, livePaneIds)
      return contexts === state.contexts ? state : { contexts }
    }),
}))
