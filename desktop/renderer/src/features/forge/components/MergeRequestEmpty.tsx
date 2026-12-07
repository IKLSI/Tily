import { BUTTON_SECONDARY_SMALL } from '../../../components/controlStyles'
import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'

interface MergeRequestEmptyProps {
  message: string
  actionLabel?: string
  onAction?: () => void
}

export function MergeRequestEmpty({ message, actionLabel, onAction }: MergeRequestEmptyProps) {
  return (
    <div className="flex flex-col items-center gap-[8px] px-[12px] py-[14px] text-center">
      <span className="flex size-[32px] items-center justify-center rounded-full bg-tily-green-soft text-tily-green-deep">
        <Icon name={IconName.MergeRequest} size={16} />
      </span>
      <p className="text-tily-sm text-tily-muted">{message}</p>
      {actionLabel && onAction && (
        <button type="button" className={`${BUTTON_SECONDARY_SMALL} whitespace-nowrap`} onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  )
}
