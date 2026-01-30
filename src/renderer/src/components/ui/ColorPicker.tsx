import React, { useEffect, useState, useCallback } from 'react'
import { hexToRgb, rgbToHsv, hsvToRgb, rgbToHex, HSV } from './colorUtils'
import { SaturationMap } from './SaturationMap'
import { HueSlider } from './HueSlider'
import { ColorInputs } from './ColorInputs'

interface ColorPickerProps {
  color: string
  onChange: (color: string) => void
}

export const ColorPicker = ({ color, onChange }: ColorPickerProps) => {
  const [hsv, setHsv] = useState<HSV>({ h: 0, s: 0, v: 1 })

  // Sync internal HSV when color prop changes
  useEffect(() => {
    const rgb = hexToRgb(color)
    const newHsv = rgbToHsv(rgb.r, rgb.g, rgb.b)
    
    setHsv(prev => ({
      h: newHsv.s > 0 ? newHsv.h : prev.h, // Keep old hue if achromatic
      s: newHsv.s,
      v: newHsv.v
    }))
  }, [color])

  const handleMapChange = useCallback((s: number, v: number) => {
    setHsv(prev => {
      const next = { ...prev, s, v }
      const rgb = hsvToRgb(next.h, next.s, next.v)
      onChange(rgbToHex(rgb.r, rgb.g, rgb.b))
      return next
    })
  }, [onChange])

  const handleHueChange = useCallback((h: number) => {
    setHsv(prev => {
      const next = { ...prev, h }
      const rgb = hsvToRgb(next.h, next.s, next.v)
      onChange(rgbToHex(rgb.r, rgb.g, rgb.b))
      return next
    })
  }, [onChange])

  const rgb = hexToRgb(color)

  return (
    <div className="flex flex-col gap-3 select-none">
      <SaturationMap 
        h={hsv.h} 
        s={hsv.s} 
        v={hsv.v} 
        color={color} 
        onChange={handleMapChange} 
      />
      <HueSlider 
        h={hsv.h} 
        onChange={handleHueChange} 
      />
      <ColorInputs 
        color={color} 
        rgb={rgb} 
        onChange={onChange} 
      />
    </div>
  )
}
