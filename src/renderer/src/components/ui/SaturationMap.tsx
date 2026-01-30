import React, { useRef, useCallback, useEffect } from 'react'

interface SaturationMapProps {
  h: number
  s: number
  v: number
  color: string
  onChange: (s: number, v: number) => void
}

export const SaturationMap = ({ h, s, v, color, onChange }: SaturationMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null)
  const [isDragging, setIsDragging] = React.useState(false)

  const handleMove = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!mapRef.current) return
    const rect = mapRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    
    onChange(x, 1 - y)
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
      ref={mapRef}
      className="w-full aspect-video rounded-md relative cursor-crosshair overflow-hidden border border-gray-600 shadow-inner"
      style={{
          backgroundColor: `hsl(${h * 360}, 100%, 50%)`,
          backgroundImage: `
              linear-gradient(to top, #000, transparent),
              linear-gradient(to right, #fff, transparent)
          `
      }}
      onMouseDown={(e) => { setIsDragging(true); handleMove(e) }}
    >
      <div 
          className="absolute w-3 h-3 border-2 border-white rounded-full shadow-md -ml-1.5 -mt-1.5 pointer-events-none"
          style={{
              left: `${s * 100}%`,
              top: `${(1 - v) * 100}%`,
              backgroundColor: color
          }}
      />
    </div>
  )
}
