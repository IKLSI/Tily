import { beforeEach, describe, expect, it } from 'vitest'
import { PreviewKind, type FilePreview } from '../../bridge/previewMessages'
import { usePreviewStore } from './previewStore'

const previewOf = (path: string, content: string): FilePreview => ({ path, name: path, kind: PreviewKind.Markdown, content, truncated: false, baseUrl: '', version: '1' })

describe('aperçu par onglet', () => {
  beforeEach(() => {
    usePreviewStore.setState({ path: null, preview: null, anchor: null, edit: null, parked: {}, deferred: {}, pendingAction: null })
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

  it('oublie aussi les aperçus différés des onglets fermés', () => {
    usePreviewStore.getState().defer('onglet-1', '/a.md')
    usePreviewStore.getState().defer('onglet-2', '/b.md')

    usePreviewStore.getState().forget(['onglet-1'])

    expect(usePreviewStore.getState().deferred).toEqual({ 'onglet-2': '/b.md' })
  })

  it('termine l’enregistrement du fichier à la fois rangé et courant', () => {
    const store = usePreviewStore.getState()
    store.open('/a.md')
    store.receive(previewOf('/a.md', 'texte'), null, false)
    store.startEdit()
    store.setDraft('modifié')
    usePreviewStore.getState().markSaving()
    usePreviewStore.getState().park('onglet-1')
    usePreviewStore.getState().open('/a.md')
    usePreviewStore.getState().receive(previewOf('/a.md', 'texte'), null, false)
    usePreviewStore.getState().startEdit()

    usePreviewStore.getState().receiveSave({ ...previewOf('/a.md', 'modifié'), version: '2' }, true)

    expect(usePreviewStore.getState().parked['onglet-1']?.edit?.saving).toBe(false)
    expect(usePreviewStore.getState().edit?.saving).toBe(false)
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
