import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ForgeKind, type MergeRequestFormData, type MergeRequestInput } from '../../bridge/forgeMessages'
import { canSubmitMergeRequest, receiveMergeRequestForm, toggleMergeRequestAssignee } from './mergeRequestFormActions'
import { EMPTY_FIELDS, MergeRequestFormMode, useMergeRequestFormStore } from './mergeRequestFormStore'

vi.mock('../../bridge/bridge', () => ({ bridge: { available: true, send: vi.fn() } }))

const REQUEST = 7

const inputWithoutAssignee: MergeRequestInput = {
  sourceBranch: 'feature/paiement',
  targetBranch: 'main',
  title: 'Paiement',
  description: '',
  reviewers: [],
  labels: [],
  draft: false,
}

const formData: MergeRequestFormData = {
  forge: { kind: ForgeKind.GitLab, host: 'gitlab.example.com', project: 'groupe/projet', webUrl: 'https://gitlab.example.com/groupe/projet' },
  root: '/depot',
  members: [{ login: 'alice', name: 'Alice' }],
  labels: [],
  sourceBranches: ['feature/paiement'],
  targetBranches: ['main'],
  defaultTarget: 'main',
  branch: {
    source: 'feature/paiement',
    target: 'main',
    publication: { local: true, published: true, ahead: 0, needsPush: false },
    commits: 1,
    title: 'Paiement',
    description: '',
    existing: [],
  },
  warnings: [],
  edit: { number: 12, reference: '!12', url: 'https://gitlab.example.com/groupe/projet/-/merge_requests/12', input: inputWithoutAssignee, assignees: [] },
}

const currentForm = () => useMergeRequestFormStore.getState().form!

describe('formulaire de modification d’une MR sans assigné', () => {
  beforeEach(() => {
    useMergeRequestFormStore.getState().open({
      mode: MergeRequestFormMode.Edit,
      path: '/depot',
      request: REQUEST,
      number: 12,
      reference: '!12',
      data: null,
      loadError: null,
      fields: EMPTY_FIELDS,
      push: false,
      titleEdited: true,
      descriptionEdited: true,
      branch: null,
      compareRequest: 0,
      comparing: false,
      compareError: null,
      submitting: false,
      submitError: null,
      closeArmed: false,
    })
    receiveMergeRequestForm(REQUEST, formData, undefined)
  })

  it('reste inchangé après avoir choisi puis retiré un assigné', () => {
    toggleMergeRequestAssignee('alice')
    toggleMergeRequestAssignee('alice')

    expect(canSubmitMergeRequest(currentForm())).toBe(false)
  })

  it('devient modifié quand un assigné est choisi', () => {
    toggleMergeRequestAssignee('alice')

    expect(canSubmitMergeRequest(currentForm())).toBe(true)
  })
})
