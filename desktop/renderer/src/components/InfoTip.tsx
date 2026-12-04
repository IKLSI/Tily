import { Icon } from './Icon'
import { IconName } from './iconName'

interface InfoTipProps {
  text: string
}

export function InfoTip({ text }: InfoTipProps) {
  return (
    <button type="button" className="inline-flex size-[20px] shrink-0 cursor-help items-center justify-center rounded-tily-sm text-tily-muted transition-colors hover:bg-tily-green-hover hover:text-tily-ink focus-visible:bg-tily-green-hover focus-visible:text-tily-ink" aria-label={text} data-tip={text} data-tip-click="">
      <Icon name={IconName.Info} size={14} />
    </button>
  )
}
