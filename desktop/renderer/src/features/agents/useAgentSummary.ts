import { useShallow } from 'zustand/react/shallow'
import type { Tab, Workspace } from '../../model/session'
import { useAgentStore } from './agentStore'
import { tabAgents, workspacesAgents } from './agentSummary'

export const useTabAgents = (tab: Tab) => useAgentStore(useShallow((state) => tabAgents(tab, state.agents)))

export const useWorkspacesAgents = (workspaces: Workspace[]) => useAgentStore(useShallow((state) => workspacesAgents(workspaces, state.agents)))
