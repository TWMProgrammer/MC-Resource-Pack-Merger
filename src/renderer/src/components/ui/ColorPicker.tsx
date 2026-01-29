import React, { useEffect, useRef, useState, useCallback } from 'react'
import { clsx } from 'clsx'

interface ColorPickerProps {
  color: string
  onChange: (color: string) => void
}

// Helpers
const hexToRgb = (hex: string) => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      }
    : { r: 0, g: 0, b: 0 }
}

const rgbToHex = (r: number, g: number, b: number) => {
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()
}

const rgbToHsv = (r: number, g: number, b: number) => {
  r /= 255
  g /= 255
  b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  let h = 0, s = 0, v = max
  const d = max - min
  s = max === 0 ? 0 : d / max

  if (max !== min) {
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      case b: h = (r - g) / d + 4; break
    }
    h /= 6
  }
  return { h, s, v }
}

const hsvToRgb = (h: number, s: number, v: number) => {
  let r = 0, g = 0, b = 0
  const i = Math.floor(h * 6)
  const f = h * 6 - i
  const p = v * (1 - s)
  const q = v * (1 - f * s)
  const t = v * (1 - (1 - f) * s)

  switch (i % 6) {
    case 0: r = v; g = t; b = p; break
    case 1: r = q; g = v; b = p; break
    case 2: r = p; g = v; b = t; break
    case 3: r = p; g = q; b = v; break
    case 4: r = t; g = p; b = v; break
    case 5: r = v; g = p; b = q; break
  }
  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255)
  }
}

export const ColorPicker = ({ color, onChange }: ColorPickerProps) => {
  const [hsv, setHsv] = useState({ h: 0, s: 0, v: 1 })
  const [isDraggingMap, setIsDraggingMap] = useState(false)
  const [isDraggingHue, setIsDraggingHue] = useState(false)
  const mapRef = useRef<HTMLDivElement>(null)
  const hueRef = useRef<HTMLDivElement>(null)

  // Sync internal HSV when color prop changes
  useEffect(() => {
    const rgb = hexToRgb(color)
    const newHsv = rgbToHsv(rgb.r, rgb.g, rgb.b)
    // Only update if significantly different to avoid loop/jitter
    // Simple check: convert back and compare? 
    // Actually, just updating is fine, but we might lose Hue if Saturation is 0.
    // If S=0, H is undefined (or 0). If we are just changing V, we want to keep H.
    // So we only update H if S > 0.
    setHsv(prev => ({
        h: newHsv.s > 0 ? newHsv.h : prev.h, // Keep old hue if achromatic
        s: newHsv.s,
        v: newHsv.v
    }))
  }, [color])

  const handleMapChange = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!mapRef.current) return
    const rect = mapRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    
    const newS = x
    const newV = 1 - y
    
    setHsv(prev => {
        const next = { ...prev, s: newS, v: newV }
        const rgb = hsvToRgb(next.h, next.s, next.v)
        onChange(rgbToHex(rgb.r, rgb.g, rgb.b))
        return next
    })
  }, [onChange])

  const handleHueChange = useCallback((e: MouseEvent | React.MouseEvent) => {
    if (!hueRef.current) return
    const rect = hueRef.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
    
    const newH = x
    
    setHsv(prev => {
        const next = { ...prev, h: newH }
        const rgb = hsvToRgb(next.h, next.s, next.v)
        onChange(rgbToHex(rgb.r, rgb.g, rgb.b))
        return next
    })
  }, [onChange])

  // Global mouse up listeners
  useEffect(() => {
    const up = () => {
      setIsDraggingMap(false)
      setIsDraggingHue(false)
    }
    const move = (e: MouseEvent) => {
      if (isDraggingMap) handleMapChange(e)
      if (isDraggingHue) handleHueChange(e)
    }
    window.addEventListener('mouseup', up)
    window.addEventListener('mousemove', move)
    return () => {
      window.removeEventListener('mouseup', up)
      window.removeEventListener('mousemove', move)
    }
  }, [isDraggingMap, isDraggingHue, handleMapChange, handleHueChange])

  const rgb = hexToRgb(color)

  const handleRgbChange = (key: 'r'|'g'|'b', val: string) => {
      let v = parseInt(val)
      if (isNaN(v)) v = 0
      v = Math.max(0, Math.min(255, v))
      const newRgb = { ...rgb, [key]: v }
      onChange(rgbToHex(newRgb.r, newRgb.g, newRgb.b))
  }

  return (
    <div className="flex flex-col gap-3 select-none">
      {/* Saturation/Value Map */}
      <div 
        ref={mapRef}
        className="w-full aspect-video rounded-md relative cursor-crosshair overflow-hidden border border-gray-600 shadow-inner"
        style={{
            backgroundColor: `hsl(${hsv.h * 360}, 100%, 50%)`,
            backgroundImage: `
                linear-gradient(to top, #000, transparent),
                linear-gradient(to right, #fff, transparent)
            `
        }}
        onMouseDown={(e) => { setIsDraggingMap(true); handleMapChange(e) }}
      >
        <div 
            className="absolute w-3 h-3 border-2 border-white rounded-full shadow-md -ml-1.5 -mt-1.5 pointer-events-none"
            style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: color
            }}
        />
      </div>

      {/* Hue Slider */}
      <div 
        ref={hueRef}
        className="w-full h-3 rounded-full relative cursor-pointer border border-gray-600"
        style={{
            background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)'
        }}
        onMouseDown={(e) => { setIsDraggingHue(true); handleHueChange(e) }}
      >
        <div 
            className="absolute w-3 h-3 bg-white border border-gray-400 rounded-full shadow -ml-1.5 top-0 pointer-events-none"
            style={{ left: `${hsv.h * 100}%` }}
        />
      </div>

      {/* Inputs */}
      <div className="flex gap-2">
        {/* Hex */}
        <div className="flex-1">
            <div className="text-[10px] text-gray-500 uppercase mb-1">Hex</div>
            <div className="flex items-center bg-[#2d2d2d] rounded border border-[#3e3e42] px-2 py-1">
                <span className="text-gray-500 text-xs">#</span>
                <input 
                    type="text" 
                    value={color.replace('#', '')}
                    onChange={(e) => {
                        const val = e.target.value
                        if (/^[0-9A-Fa-f]{0,6}$/.test(val)) {
                            if (val.length === 6) onChange('#' + val)
                            // We could allow partial typing, but props need valid color. 
                            // For now let's just let parent handle valid colors or handle local state if we want strict typing.
                            // But here we just fire change if 6 chars.
                            // A better way is to pass local value but for simplicity:
                        }
                    }}
                    onBlur={(e) => {
                         // Validate on blur
                    }}
                    className="w-full bg-transparent border-none outline-none text-xs text-white font-mono uppercase ml-1"
                />
            </div>
        </div>
      </div>
      
      {/* RGB */}
      <div className="grid grid-cols-3 gap-2">
        <div>
            <div className="text-[10px] text-gray-500 uppercase mb-1">R</div>
            <input 
                type="number" 
                value={rgb.r}
                onChange={(e) => handleRgbChange('r', e.target.value)}
                className="w-full bg-[#2d2d2d] border border-[#3e3e42] rounded px-2 py-1 text-xs text-white font-mono text-center outline-none focus:border-accent"
            />
        </div>
        <div>
            <div className="text-[10px] text-gray-500 uppercase mb-1">G</div>
            <input 
                type="number" 
                value={rgb.g}
                onChange={(e) => handleRgbChange('g', e.target.value)}
                className="w-full bg-[#2d2d2d] border border-[#3e3e42] rounded px-2 py-1 text-xs text-white font-mono text-center outline-none focus:border-accent"
            />
        </div>
        <div>
            <div className="text-[10px] text-gray-500 uppercase mb-1">B</div>
            <input 
                type="number" 
                value={rgb.b}
                onChange={(e) => handleRgbChange('b', e.target.value)}
                className="w-full bg-[#2d2d2d] border border-[#3e3e42] rounded px-2 py-1 text-xs text-white font-mono text-center outline-none focus:border-accent"
            />
        </div>
      </div>
    </div>
  )
}
