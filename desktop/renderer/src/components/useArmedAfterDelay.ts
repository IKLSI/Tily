import { useEffect, useState } from 'react'

const ARM_DELAY_MS = 600

export const useArmedAfterDelay = (delayed: boolean): boolean => {
  const [armed, setArmed] = useState(!delayed)

  useEffect(() => {
    if (!delayed) {
      return
    }
    const timer = setTimeout(() => setArmed(true), ARM_DELAY_MS)
    return () => clearTimeout(timer)
  }, [delayed])

  return armed
}
