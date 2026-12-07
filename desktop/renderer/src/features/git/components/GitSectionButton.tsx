import { Icon } from '../../../components/Icon'
import type { IconName } from '../../../components/iconName'
import { ROW_ACTION } from '../../right-panel/components/rightPanelStyles'

interface GitSectionButtonProps {
  icon: IconName
  label: string
  disabled?: boolean
  onClick: () => void
}

export function GitSectionButton({ icon, label, disabled = false, onClick }: GitSectionButtonProps) {
  const handleClick = () => {
    if (!disabled) {
      onClick()
    }
  }

  return (
    <button type="button" className={`${ROW_ACTION} aria-disabled:cursor-default aria-disabled:opacity-40`} aria-label={label} aria-disabled={disabled} data-tip={label} onClick={handleClick}>
      <Icon name={icon} />
    </button>
  )
}
