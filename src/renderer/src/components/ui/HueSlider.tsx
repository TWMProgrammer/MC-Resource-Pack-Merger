import React, { useRef, useCallback, useEffect } from 'react'

interface HueSliderProps {
  h: number
  onChange: (h: number) => void
}

export const HueSlider = ({ h, onChange }: HueSliderProps) => {
  const hueRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = React.useState(false)

  const handleMove = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!hueRef.current) return
    const rect = hueRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    onChange(x)
  }, [onChange])

  useEffect(() => {
    const up = () => setIsDragging(false)
    const move = (e: MouseEvent) => {
      if (isDragging) handleMove(e)
    }
    window.addEventListener('mouseup', up)
    window.addEventListener('mousemove', move)
    return () => {
      window.removeEventListener('mouseup', up)
      window.removeEventListener('mousemove', move)
    }
  }, [isDragging, handleMove])

  return (
    <div 
      ref={hueRef}
      className="w-full h-3 rounded-full relative cursor-pointer border border-gray-600"
      style={{
          background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)'
      }}
      onMouseDown={(e) => { setIsDragging(true); handleMove(e) }}
    >
      <div 
          className="absolute w-3 h-3 bg-white border border-gray-400 rounded-full shadow -ml-1.5 top-0 pointer-events-none"
          style={{ left: `${h * 100}%` }}
      />
    </div>
  )
}
