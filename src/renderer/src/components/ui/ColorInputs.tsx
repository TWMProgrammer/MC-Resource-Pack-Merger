import React from 'react'
import { RGB, rgbToHex, hexToRgb } from './colorUtils'

interface ColorInputsProps {
  color: string
  rgb: RGB
  onChange: (color: string) => void
}

export const ColorInputs = ({ color, rgb, onChange }: ColorInputsProps) => {
  const handleRgbChange = (key: keyof RGB, val: string) => {
    let v = parseInt(val)
    if (isNaN(v)) v = 0
    v = Math.max(0, Math.min(255, v))
    const newRgb = { ...rgb, [key]: v }
    onChange(rgbToHex(newRgb.r, newRgb.g, newRgb.b))
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Hex Input */}
      <div className="flex gap-2">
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
                  if (val.length === 6 || val.length === 3) onChange('#' + val)
                }
              }}
              className="w-full bg-transparent border-none outline-none text-xs text-white font-mono uppercase ml-1"
            />
          </div>
        </div>
      </div>
      
      {/* RGB Inputs */}
      <div className="grid grid-cols-3 gap-2">
        {(['r', 'g', 'b'] as const).map((key) => (
          <div key={key}>
            <div className="text-[10px] text-gray-500 uppercase mb-1">{key.toUpperCase()}</div>
            <input 
              type="number" 
              value={rgb[key]}
              onChange={(e) => handleRgbChange(key, e.target.value)}
              className="w-full bg-[#2d2d2d] border border-[#3e3e42] rounded px-2 py-1 text-xs text-white font-mono text-center outline-none focus:border-accent"
            />
          </div>
        ))}
      </div>
    </div>
  )
}
