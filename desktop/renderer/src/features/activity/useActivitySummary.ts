import { useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import type { Session } from '../../model/session'
import { useActivityStore } from './activityStore'
import { tabUsages, usageOf } from './activityView'

export const useActivitySummary = (session: Session) => {
  const { panes, backendProcesses, electron } = useActivityStore(useShallow((state) => ({ panes: state.panes, backendProcesses: state.host, electron: state.electron })))
  const tabs = useMemo(() => tabUsages(session, panes), [session, panes])
  const host = useMemo(() => [...electron, ...backendProcesses], [electron, backendProcesses])
  const total = useMemo(() => usageOf([...host, ...tabs.flatMap((tab) => tab.processes)]), [host, tabs])
  const hostUsage = useMemo(() => usageOf(host), [host])
  return { tabs, host, total, hostUsage }
}
