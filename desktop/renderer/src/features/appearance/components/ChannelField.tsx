import { useState, type ChangeEvent, type KeyboardEvent } from 'react'

interface ChannelFieldProps {
  label: string
  value: string
  width: string
  normalize: (input: string) => string | null
  onCommit: (normalized: string) => void
}

const FIELD = 'h-[26px] min-w-0 rounded-tily-sm border bg-transparent px-[6px] text-center font-mono text-tily-sm text-tily-ink outline-none focus:border-tily-muted'

export function ChannelField({ label, value, width, normalize, onCommit }: ChannelFieldProps) {
  const [draft, setDraft] = useState(value)
  const [syncedValue, setSyncedValue] = useState(value)
  if (value !== syncedValue) {
    setSyncedValue(value)
    setDraft(value)
  }

  const invalid = normalize(draft) === null

  const commit = () => {
    const normalized = normalize(draft)
    if (normalized === null) {
      setDraft(value)
      return
    }
    onCommit(normalized)
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    setDraft(event.target.value)
    const normalized = normalize(event.target.value)
    if (normalized !== null) {
      onCommit(normalized)
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commit()
    }
  }

  return (
    <label className={`flex flex-col items-center gap-[3px] ${width}`}>
      <input
        value={draft}
        spellCheck={false}
        aria-label={label}
        aria-invalid={invalid}
        className={`${FIELD} w-full ${invalid ? 'border-tily-error/70' : 'border-tily-line'}`}
        onChange={handleChange}
        onBlur={commit}
        onKeyDown={handleKeyDown}
      />
      <span className="text-[10px] font-medium text-tily-muted uppercase">{label}</span>
    </label>
  )
}
