import { authorColor, avatarBackground, avatarInk } from '../authorAvatar'
import { initials } from '../gitLabels'

interface GitAvatarProps {
  author: string
  email: string
  size?: number
}

const INITIALS_RATIO = 0.42

export function GitAvatar({ author, email, size = 16 }: GitAvatarProps) {
  const color = authorColor(email)
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${avatarBackground(color)} ${avatarInk(color)}`}
      style={{ width: size, height: size, fontSize: Math.round(size * INITIALS_RATIO) }}
    >
      {initials(author)}
    </span>
  )
}
