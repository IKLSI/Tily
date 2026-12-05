import type { Tab } from '../model/session'

export interface ExportedTerminal {
  snapshot: string
  cols: number
  rows: number
}

export interface TransferredTab {
  workspaceId: string
  workspaceName: string
  tab: Tab
}

export interface TransferPayload {
  tabs: TransferredTab[]
  terminals: Record<string, ExportedTerminal>
}

export enum TransferDestination {
  New = 'new',
  Main = 'main',
}

export type WindowHostMessage = { type: 'window.held' } | { type: 'window.receive'; payload: TransferPayload } | { type: 'window.closeRequested' }

export type WindowWebMessage =
  | { type: 'window.hold'; panes: string[] }
  | { type: 'window.transfer'; to: TransferDestination; panes: string[]; payload: TransferPayload }
  | { type: 'window.adopted'; panes: string[] }
  | { type: 'window.release'; panes: string[] }
  | { type: 'window.empty' }
