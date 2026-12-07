import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useHostStore } from '../stores/hostStore'
import { CLONE_FOLDER_FIELD } from '../features/clone/cloneActions'
import { routePickedPath } from './pickedPath'

const receivers = vi.hoisted(() => ({ cloneFolder: vi.fn() }))

vi.mock('../features/clone/cloneReceivers', () => ({ receiveCloneFolderPicked: receivers.cloneFolder }))
vi.mock('../features/worktrees/worktreeReceivers', () => ({ receiveWorktreeFolderPicked: vi.fn(), receiveWorktreeRepositoryPicked: vi.fn() }))

describe('routePickedPath', () => {
  beforeEach(() => {
    receivers.cloneFolder.mockClear()
    useHostStore.setState({ pickedPath: null })
  })

  it('confie le chemin au récepteur de son champ', () => {
    routePickedPath(CLONE_FOLDER_FIELD, '/Users/moi/Developer')

    expect(receivers.cloneFolder).toHaveBeenCalledWith('/Users/moi/Developer')
    expect(useHostStore.getState().pickedPath).toBeNull()
  })

  it('range dans le store le chemin d’un champ sans récepteur', () => {
    routePickedPath('settings.projectsRoot', '/Users/moi/Projets')

    expect(useHostStore.getState().pickedPath).toEqual({ field: 'settings.projectsRoot', path: '/Users/moi/Projets' })
    expect(receivers.cloneFolder).not.toHaveBeenCalled()
  })
})
