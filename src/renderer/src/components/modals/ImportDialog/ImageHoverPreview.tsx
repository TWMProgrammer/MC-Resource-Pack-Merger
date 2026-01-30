import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Package } from 'lucide-react'

interface ImageHoverPreviewProps {
  importPath: string
  importRoot?: string
  relPath?: string
  currentPath: string | null
  isVisible: boolean
  x: number
  y: number
}

export const ImageHoverPreview = ({ importPath, importRoot, relPath, currentPath, isVisible, x, y }: ImageHoverPreviewProps) => {
  const [importImgData, setImportImgData] = useState<string | null>(null)
  const [currentImgData, setCurrentImgData] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (isVisible) {
      loadPreviews()
    }
  }, [isVisible, importPath, importRoot, relPath, currentPath])

  const loadPreviews = async () => {
    setLoading(true)
    setError(false)
    try {
      const loadImg = async (path: string, root?: string, relative?: string) => {
        const ext = path.split('.').pop()?.toLowerCase()
        let content: string | null;
        
        if (root && relative) {
          content = await window.api.readPackFile(root, relative, 'binary')
        } else {
          content = await window.api.readFile(path, 'binary')
        }
        
        if (!content) return null;
        return `data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${content}`
      }

      const [importData, currentData] = await Promise.all([
        loadImg(importPath, importRoot, relPath),
        currentPath ? loadImg(currentPath).catch(() => null) : Promise.resolve(null)
      ])

      setImportImgData(importData)
      setCurrentImgData(currentData)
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
            top: y - 112, // Adjusted for taller preview
            zIndex: 9999,
            pointerEvents: 'none'
          }}
          className="flex gap-3"
        >
          {/* Current (Target) Image */}
          <div className="w-48 h-56 rounded-xl bg-[#0a0a0a] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col p-2">
            <div className="text-[9px] font-black uppercase tracking-widest text-text-primary/30 mb-1 px-1">Current</div>
            <div className="flex-1 flex items-center justify-center relative bg-white/5 rounded-lg overflow-hidden border border-white/5">
              {loading ? (
                <div className="w-6 h-6 border-2 border-accent/20 border-t-accent rounded-full animate-spin" />
              ) : currentImgData ? (
                <img
                  src={currentImgData}
                  alt="Current"
                  className="w-full h-full object-contain image-render-pixelated"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-text-primary/20">
                  <Package size={24} />
                  <span className="text-[8px] font-black uppercase tracking-widest">{currentPath ? 'Not Found' : 'No Target'}</span>
                </div>
              )}
            </div>
          </div>

          {/* Import (Source) Image */}
          <div className="w-48 h-56 rounded-xl bg-[#0a0a0a] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col p-2">
            <div className="text-[9px] font-black uppercase tracking-widest text-accent mb-1 px-1">Incoming</div>
            <div className="flex-1 flex items-center justify-center relative bg-accent/5 rounded-lg overflow-hidden border border-accent/10">
              {loading ? (
                <div className="w-6 h-6 border-2 border-accent/20 border-t-accent rounded-full animate-spin" />
              ) : error ? (
                <div className="flex flex-col items-center gap-2 text-red-500/50">
                  <Package size={24} />
                  <span className="text-[8px] font-black uppercase tracking-widest">Load Error</span>
                </div>
              ) : importImgData ? (
                <img
                  src={importImgData}
                  alt="Import"
                  className="w-full h-full object-contain image-render-pixelated"
                />
              ) : null}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  )
}
