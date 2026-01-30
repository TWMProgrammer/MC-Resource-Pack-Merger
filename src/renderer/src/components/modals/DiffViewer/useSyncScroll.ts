import { useRef, useCallback } from 'react'

export const useSyncScroll = () => {
  const leftScrollRef = useRef<HTMLDivElement>(null)
  const rightScrollRef = useRef<HTMLDivElement>(null)
  const isSyncingRef = useRef(false)

  const handleScroll = useCallback((source: 'left' | 'right') => {
    if (isSyncingRef.current) return

    const sourceEl = source === 'left' ? leftScrollRef.current : rightScrollRef.current
    const targetEl = source === 'left' ? rightScrollRef.current : leftScrollRef.current

    if (!sourceEl || !targetEl) return

    isSyncingRef.current = true
    const scrollPercentage = sourceEl.scrollTop / (sourceEl.scrollHeight - sourceEl.clientHeight)
    targetEl.scrollTop = scrollPercentage * (targetEl.scrollHeight - targetEl.clientHeight)

    setTimeout(() => {
      isSyncingRef.current = false
    }, 50)
  }, [])

  return {
    leftScrollRef,
    rightScrollRef,
    handleScroll
  }
}
