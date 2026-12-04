import { useRef, useState } from 'react'
import { useGitStore } from '../gitStore'
import { GITMOJIS, withGitmoji } from '../gitmojis'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import { FloatingMenu } from '../../../components/FloatingMenu'
import type { ActionMenuItem } from '../../../components/ActionMenu'

const BUTTON = 'flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-tily-sm text-tily-muted hover:bg-tily-green-hover hover:text-tily-ink'

export function GitmojiButton() {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null)

  const handleOpen = () => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect) {
      setAnchor({ x: rect.left, y: rect.top })
    }
  }
  const handleClose = () => setAnchor(null)
  const items: ActionMenuItem[] = GITMOJIS.map(({ emoji, label }) => ({
    id: emoji,
    label: `${emoji}  ${label}`,
    run: () => {
      const { message, setMessage } = useGitStore.getState()
      setMessage(withGitmoji(message, emoji))
      handleClose()
    },
  }))

  return (
    <>
      <button ref={buttonRef} type="button" className={BUTTON} aria-label="Insérer un gitmoji" aria-haspopup="menu" data-tip="Insérer un gitmoji au début du message" onClick={handleOpen}>
        <Icon name={IconName.Smile} size={14} />
      </button>
      {anchor && <FloatingMenu x={anchor.x} y={anchor.y} label="Gitmojis" items={items} scrollable onClose={handleClose} />}
    </>
  )
}
