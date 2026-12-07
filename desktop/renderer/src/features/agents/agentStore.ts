import { create } from 'zustand'
import type { PaneAgent } from '../../bridge/messages'

export const agentKey = (agent: PaneAgent): string => `${agent.state}|${agent.message ?? ''}`

interface AgentStoreState {
  agents: Record<string, PaneAgent>
  acknowledged: Record<string, string>
  since: Record<string, number>
  setAgents: (panes: PaneAgent[]) => void
  acknowledge: (paneId: string) => void
}

const sameFields = <T extends object>(left: T, right: T): boolean => {
  const leftKeys = Object.keys(left) as (keyof T)[]
  return leftKeys.length === Object.keys(right).length && leftKeys.every((key) => left[key] === right[key])
}

const keptIfEqual = <T extends object>(previous: T, next: T): T => (sameFields(previous, next) ? previous : next)

export const useAgentStore = create<AgentStoreState>()((set) => ({
  agents: {},
  acknowledged: {},
  since: {},
  setAgents: (panes) =>
    set((state) => {
      const agents = keptIfEqual(
        state.agents,
        Object.fromEntries(
          panes.map((agent) => {
            const previous = state.agents[agent.paneId]
            return [agent.paneId, previous ? keptIfEqual(previous, agent) : agent]
          }),
        ),
      )
      const acknowledged = keptIfEqual(state.acknowledged, Object.fromEntries(Object.entries(state.acknowledged).filter(([paneId, key]) => agents[paneId] !== undefined && agentKey(agents[paneId]) === key)))
      const now = Date.now()
      const since = keptIfEqual(
        state.since,
        Object.fromEntries(
          panes.map((agent) => {
            const previous = state.agents[agent.paneId]
            return [agent.paneId, previous && agentKey(previous) === agentKey(agent) ? (state.since[agent.paneId] ?? now) : now]
          }),
        ),
      )
      return agents === state.agents && acknowledged === state.acknowledged && since === state.since ? state : { agents, acknowledged, since }
    }),
  acknowledge: (paneId) =>
    set((state) => {
      const agent = state.agents[paneId]
      return agent ? { acknowledged: { ...state.acknowledged, [paneId]: agentKey(agent) } } : state
    }),
}))
