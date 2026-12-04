import { beforeEach, describe, expect, it } from 'vitest'
import { PreviewKind, type FilePreview } from '../../bridge/previewMessages'
import { usePreviewStore } from './previewStore'

const previewOf = (path: string, content: string): FilePreview => ({ path, name: path, kind: PreviewKind.Markdown, content, truncated: false, baseUrl: '', version: '1' })

describe('aperçu par onglet', () => {
  beforeEach(() => {
    usePreviewStore.setState({ path: null, preview: null, anchor: null, edit: null, parked: {}, pendingAction: null })
  })

  it('range l’aperçu affiché avec son brouillon puis le restitue', () => {
    const store = usePreviewStore.getState()
    store.open('/a.md')
    store.receive(previewOf('/a.md', 'texte'), null, false)
    store.startEdit()
    store.setDraft('modifié')

    usePreviewStore.getState().park('onglet-1')

    expect(usePreviewStore.getState().path).toBeNull()
    expect(usePreviewStore.getState().restore('onglet-2')).toBeNull()
    expect(usePreviewStore.getState().restore('onglet-1')).toBe('/a.md')
    expect(usePreviewStore.getState().edit?.draft).toBe('modifié')
    expect(usePreviewStore.getState().parked).toEqual({})
  })

  it('ne range rien quand aucun aperçu n’est affiché', () => {
    usePreviewStore.getState().park('onglet-1')

    expect(usePreviewStore.getState().parked).toEqual({})
  })

  it('oublie les onglets fermés', () => {
    usePreviewStore.getState().open('/a.md')
    usePreviewStore.getState().park('onglet-1')
    usePreviewStore.getState().open('/b.md')
    usePreviewStore.getState().park('onglet-2')

    usePreviewStore.getState().forget(['onglet-1'])

    expect(Object.keys(usePreviewStore.getState().parked)).toEqual(['onglet-2'])
  })

  it('met à jour l’entrée d’un onglet quitté pendant son enregistrement', () => {
    const store = usePreviewStore.getState()
    store.open('/a.md')
    store.receive(previewOf('/a.md', 'texte'), null, false)
    store.startEdit()
    store.setDraft('modifié')
    usePreviewStore.getState().markSaving()
    usePreviewStore.getState().park('onglet-1')

    usePreviewStore.getState().receiveSave({ ...previewOf('/a.md', 'modifié'), version: '2' }, true)

    const entry = usePreviewStore.getState().parked['onglet-1']
    expect(entry?.edit?.saving).toBe(false)
    expect(entry?.edit?.base).toBe('modifié')
    expect(entry?.preview?.version).toBe('2')
  })
})
