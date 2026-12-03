import type { ProcessCategory, ProcessUsage } from '../../../bridge/activityMessages'
import { byCategory, CATEGORY_LABELS, COUNTED_CATEGORIES, countedLabel } from '../activityView'
import { ActivityUsageLine } from './ActivityUsageLine'

interface ActivityCategoryLinesProps {
  processes: ProcessUsage[]
  categories: ProcessCategory[]
}

export function ActivityCategoryLines({ processes, categories }: ActivityCategoryLinesProps) {
  return byCategory(processes, categories).map(({ category, usage, names }) => (
    <div key={category} className="flex flex-col gap-[2px]">
      <ActivityUsageLine label={COUNTED_CATEGORIES.includes(category) ? countedLabel(CATEGORY_LABELS[category], usage.count) : CATEGORY_LABELS[category]} usage={usage} />
      {names.map(({ name, usage: nameUsage }) => (
        <ActivityUsageLine key={name} detail label={countedLabel(name, nameUsage.count)} usage={nameUsage} />
      ))}
    </div>
  ))
}
