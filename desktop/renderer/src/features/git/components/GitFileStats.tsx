interface GitFileStatsProps {
  added?: number
  deleted?: number
}

export function GitFileStats({ added, deleted }: GitFileStatsProps) {
  if (added === undefined || deleted === undefined) {
    return null
  }
  return (
    <span className="flex shrink-0 items-baseline gap-[6px] text-tily-xs tabular-nums">
      {added > 0 && <span className="text-tily-diff-added-ink">{`+${added}`}</span>}
      {deleted > 0 && <span className="text-tily-diff-removed-ink">{`−${deleted}`}</span>}
    </span>
  )
}
