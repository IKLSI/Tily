import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'

interface EyeDropperButtonProps {
  onPick: (color: string) => void
}

interface EyeDropperApi {
  open: () => Promise<{ sRGBHex: string }>
}

declare global {
  interface Window {
    EyeDropper?: new () => EyeDropperApi
  }
}

export function EyeDropperButton({ onPick }: EyeDropperButtonProps) {
  const EyeDropper = window.EyeDropper
  if (!EyeDropper) {
    return null
  }

  const pickFromScreen = async () => {
    try {
      const { sRGBHex } = await new EyeDropper().open()
      onPick(sRGBHex)
    } catch {
      return
    }
  }

  return (
    <button
      type="button"
      aria-label="Prélever une couleur à l’écran"
      data-tip="Pipette"
      className="inline-flex h-[28px] w-[28px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-tily-line text-tily-muted hover:border-tily-muted/50 hover:text-tily-ink"
      onClick={pickFromScreen}
    >
      <Icon name={IconName.Pipette} size={14} />
    </button>
  )
}
