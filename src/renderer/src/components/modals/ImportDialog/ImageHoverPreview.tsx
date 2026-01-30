import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Package } from 'lucide-react'

interface ImageHoverPreviewProps {
  path: string
  isVisible: boolean
  x: number
  y: number
}

export const ImageHoverPreview = ({ path, isVisible, x, y }: ImageHoverPreviewProps) => {
  const [imgData, setImgData] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (isVisible && path) {
      loadPreview()
    }
  }, [isVisible, path])

  const loadPreview = async () => {
    setLoading(true)
    setError(false)
    try {
      const ext = path.split('.').pop()?.toLowerCase()
      const content = await window.api.readFile(path, 'binary')
      setImgData(`data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${content}`)
    } catch (err) {
      console.error('Failed to load image preview:', err)
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  return createPortal(
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, x: -10 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          exit={{ opacity: 0, scale: 0.9, x: -10 }}
          style={{
            position: 'fixed',
            left: x + 24,
            top: y - 96, // Center vertically (height is 192px)
            zIndex: 9999,
            pointerEvents: 'none'
          }}
          className="w-48 h-48 rounded-xl bg-[#0a0a0a] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex items-center justify-center p-2"
        >
          {loading ? (
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-2 border-accent/20 border-t-accent rounded-full animate-spin" />
              <span className="text-[10px] font-black uppercase tracking-widest text-text-primary/40">Loading</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-2 text-red-500/50">
              <Package size={32} />
              <span className="text-[10px] font-black uppercase tracking-widest">Load Error</span>
            </div>
          ) : imgData ? (
            <img
              src={imgData}
              alt="Preview"
              className="w-full h-full object-contain image-render-pixelated rounded-lg shadow-inner bg-white/5"
            />
          ) : null}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
