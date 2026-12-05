import { describe, expect, it } from 'vitest'
import { createWorkspace, DEFAULT_GIT_GRAPH, EXPLORER_DEFAULT, SIDEBAR_DEFAULT, type Session, type Workspace } from './session'
import { settleGroups } from './workspaceGroups'

interface GroupFixture {
  name: string
  input: { active: string; groups: { id: string; name: string }[]; workspaces: { id: string; group?: string }[] }
  expected: { groups: string[]; workspaces: { id: string; group?: string }[] }
}

const fixtures = Object.values(
  import.meta.glob<GroupFixture>('../../../../backend/tests/fixtures/session-groups/*.json', { eager: true, import: 'default' }),
)

const toSession = (fixture: GroupFixture): Session => ({
  version: 2,
  workspaces: fixture.input.workspaces.map((entry): Workspace => {
    const workspace: Workspace = { ...createWorkspace(entry.id, '/tmp', 'zsh'), id: entry.id }
    if (entry.group !== undefined) {
      workspace.group = entry.group
    }
    return workspace
  }),
  groups: fixture.input.groups.map((group) => ({ ...group })),
  active: fixture.input.active,
  sidebar: SIDEBAR_DEFAULT,
  sidebarCollapsed: false,
  explorerWidth: EXPLORER_DEFAULT,
  gitGraph: DEFAULT_GIT_GRAPH,
  closed: [],
  favorites: [],
})

describe('workspaceGroups fixtures partagées', () => {
  it.each(fixtures.map((fixture) => [fixture.name, fixture] as const))('%s', (_name, fixture) => {
    const session = toSession(fixture)

    settleGroups(session, session.active)

    expect(session.groups.map((group) => group.id)).toEqual(fixture.expected.groups)
    expect(session.workspaces.map((workspace) => ({ id: workspace.id, group: workspace.group }))).toEqual(
      fixture.expected.workspaces.map((entry) => ({ id: entry.id, group: entry.group })),
    )
  })
})
