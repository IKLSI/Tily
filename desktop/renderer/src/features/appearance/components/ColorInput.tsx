import { createPortal } from 'react-dom'
import { ColorPicker } from './ColorPicker'
import { useColorPopover } from './useColorPopover'

interface ColorInputProps {
  value: string
  label: string
  selected?: boolean
  onChange: (color: string) => void
}

const SWATCH = 'h-6 w-6 shrink-0 cursor-pointer rounded-full border border-tily-line p-0'
const SELECTED = 'outline-2 outline-offset-2 outline-tily-ink'

export function ColorInput({ value, label, selected = false, onChange }: ColorInputProps) {
  const { open, toggle, buttonRef, popoverRef } = useColorPopover()

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        data-tip={label}
        className={selected ? `${SWATCH} ${SELECTED}` : SWATCH}
        style={{ backgroundColor: value }}
        onClick={toggle}
      />
      {open
        ? createPortal(
            <div
              ref={popoverRef}
              role="dialog"
              aria-label={label}
              className="fixed z-50 rounded-tily-md border border-tily-line bg-tily-raised shadow-tily-dialog"
              style={{ left: 0, top: 0, visibility: 'hidden' }}
              onKeyDown={(event) => event.stopPropagation()}
            >
              <ColorPicker value={value} onChange={onChange} />
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
