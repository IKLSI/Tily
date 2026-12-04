import { Icon } from './Icon'
import { IconName } from './iconName'

interface InfoTipProps {
  text: string
}

export function InfoTip({ text }: InfoTipProps) {
  return (
    <button type="button" className="inline-flex shrink-0 cursor-help rounded-full p-0.5 text-tily-muted transition-colors hover:bg-tily-raised hover:text-tily-ink focus-visible:bg-tily-raised focus-visible:text-tily-ink focus-visible:outline-2 focus-visible:outline-tily-focus" aria-label={text} data-tip={text} data-tip-click="">
      <Icon name={IconName.Info} size={14} />
    </button>
  )
}
