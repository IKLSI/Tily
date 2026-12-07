import { DialogBackdrop } from '../../../components/DialogBackdrop'
import { DialogLayer, DialogPlacement } from '../../../components/dialogLayout'
import { useEffect, useRef } from 'react'
import { closeGroupColorDialog } from '../appearanceActions'
import { useAppearanceStore } from '../../../stores/appearanceStore'
import { useSessionStore } from '../../../stores/sessionStore'
import { findGroup } from '../../../model/workspaceGroups'
import { AccentSwatches } from './AccentSwatches'
import { keepTabInside } from '../../../components/focusTrap'
import { useEscapeKey } from '../../../components/useEscapeKey'
import { SETTINGS_PRIMARY } from '../../settings/components/settingsStyles'

interface GroupColorContentProps {
  groupId: string
  name: string
  color?: string
}

function GroupColorContent({ groupId, name, color }: GroupColorContentProps) {
  const presets = useAppearanceStore((store) => store.accentPresets)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEscapeKey(closeGroupColorDialog)

  useEffect(() => {
    closeRef.current?.focus()
  }, [])

  const handleColorChange = (value: string | undefined) => useSessionStore.getState().setGroupColor(groupId, value)
  const title = `Couleur du groupe « ${name} »`

  return (
    <DialogBackdrop layer={DialogLayer.Alert} placement={DialogPlacement.Center} onDismiss={closeGroupColorDialog}>
      <div role="dialog" aria-label={title} className="flex w-[460px] max-w-[94vw] flex-col rounded-tily-lg border border-tily-line bg-tily-raised shadow-tily-dialog" onKeyDown={keepTabInside}>
        <div className="flex items-center gap-1.5 border-b border-tily-line px-4 py-3">
          <h2 className="min-w-0 truncate text-tily-lg font-semibold text-tily-ink">{title}</h2>
        </div>
        <div className="flex flex-col gap-3 px-4 py-4">
          <AccentSwatches presets={presets} value={color} fallbackLabel="Aucune" onChange={handleColorChange} />
        </div>
        <div className="flex items-center justify-end border-t border-tily-line px-4 py-3">
          <button ref={closeRef} type="button" className={SETTINGS_PRIMARY} data-tip="Échap" onClick={closeGroupColorDialog}>
            Fermer
          </button>
        </div>
      </div>
    </DialogBackdrop>
  )
}

export function GroupColorDialog() {
  const groupId = useAppearanceStore((store) => store.groupColorId)
  const group = useSessionStore((store) => (store.session ? findGroup(store.session, groupId ?? undefined) : undefined))
  if (!group) {
    return null
  }
  return <GroupColorContent key={group.id} groupId={group.id} name={group.name} color={group.color} />
}
