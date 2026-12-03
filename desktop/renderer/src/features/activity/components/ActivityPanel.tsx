import { Icon } from '../../../components/Icon'
import { IconName } from '../../../components/iconName'
import type { Session } from '../../../model/session'
import { useActivityStore } from '../activityStore'
import { HOST_CATEGORIES, HOST_ROW_ID, PANE_CATEGORIES, ramShare } from '../activityView'
import { useActivitySummary } from '../useActivitySummary'
import { useActivityWatch } from '../useActivityWatch'
import { ActivityCategoryLines } from './ActivityCategoryLines'
import { ActivityFigures } from './ActivityFigures'
import { ActivityRow } from './ActivityRow'

interface ActivityPanelProps {
  session: Session
}

export function ActivityPanel({ session }: ActivityPanelProps) {
  const expanded = useActivityStore((state) => state.expanded)
  const open = useActivityStore((state) => state.open)
  const toggleExpanded = useActivityStore((state) => state.toggleExpanded)
  const toggleOpen = useActivityStore((state) => state.toggleOpen)
  const { tabs, host, total, hostUsage } = useActivitySummary(session)
  useActivityWatch()

  return (
    <section className={`shrink-0 border-t border-tily-line-soft px-[8px] ${expanded ? 'pb-[8px]' : ''}`} aria-label="Activité">
      <button type="button" aria-expanded={expanded} className="flex h-[32px] w-full cursor-pointer items-center gap-[6px] px-[8px] text-tily-xs font-semibold tracking-[0.08em] text-tily-muted uppercase hover:text-tily-ink" onClick={toggleExpanded}>
        <Icon name={IconName.Chevron} size={10} className={`transition-transform duration-[120ms] ease-out ${expanded ? 'rotate-90' : ''}`} />
        <span>Activité</span>
        {total.count > 0 && (
          <span className="flex flex-1 justify-end font-normal tracking-normal normal-case">
            <ActivityFigures usage={total} />
          </span>
        )}
      </button>
      {expanded && (
        <div className="flex max-h-[40vh] flex-col gap-[2px] overflow-auto pt-[2px]">
          {total.count === 0 && <p className="px-[8px] py-[4px] text-tily-xs text-tily-muted">Mesure en cours…</p>}
          {hostUsage.count > 0 && (
            <ActivityRow id={HOST_ROW_ID} label={<span className="truncate">Interface Tily</span>} usage={hostUsage} share={ramShare(hostUsage, total)} open={open.includes(HOST_ROW_ID)} onToggle={toggleOpen}>
              <ActivityCategoryLines processes={host} categories={HOST_CATEGORIES} />
            </ActivityRow>
          )}
          {tabs.map((tab) => (
            <ActivityRow
              key={tab.id}
              id={tab.id}
              label={
                <span className="truncate">
                  <span className="text-tily-muted">{tab.workspaceName} › </span>
                  {tab.tabName}
                </span>
              }
              usage={tab.usage}
              share={ramShare(tab.usage, total)}
              open={open.includes(tab.id)}
              onToggle={toggleOpen}
            >
              <ActivityCategoryLines processes={tab.processes} categories={PANE_CATEGORIES} />
            </ActivityRow>
          ))}
        </div>
      )}
    </section>
  )
}
