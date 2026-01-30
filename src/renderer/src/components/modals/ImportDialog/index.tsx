import { useState, useRef, useEffect, useCallback } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { DiffViewer } from '../DiffViewer'
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { AnimatePresence } from 'framer-motion'
import { useImportLogic } from './useImportLogic'
import { ImportItem } from './types'
import { ImageHoverPreview } from './ImageHoverPreview'

// New sub-components
import { ImportHeader } from './components/ImportHeader'
import { ImportProcessing } from './components/ImportProcessing'
import { ImportToolbar } from './components/ImportToolbar'
import { ImportTree } from './components/ImportTree'
import { ImportSidebar } from './components/ImportSidebar'

export const ImportDialog = () => {
  const { activeModal, importSource, sourceQueue } = useAppStore()
  const currentSource = sourceQueue.find(s => s.path === importSource)
  const treeContainerRef = useRef<HTMLDivElement>(null)
  const [treeHeight, setTreeHeight] = useState(600)
  const [diffTarget, setDiffTarget] = useState<{ current: string, import: string, item: ImportItem } | null>(null)
  const [hoveredImage, setHoveredImage] = useState<{ import: string, current: string | null, relPath?: string, x: number, y: number } | null>(null)

  const {
    items,
    conflicts,
    newCount,
    analyzing,
    error,
    zipProgress,
    scanProgress,
    importRoot,
    actualTarget,
    defaultResolution,
    initialOpenState,
    handleImport,
    handleDiffResolve,
    changeAction,
    updateDefaultResolution,
    handleClose
  } = useImportLogic()

  const onHoverImage = useCallback((paths: { import: string, current: string | null, relPath?: string } | null, x: number, y: number) => {
    setHoveredImage(paths ? { ...paths, x, y } : null)
  }, [])

  const handleOpenDiff = useCallback((item: ImportItem) => {
    if (!importRoot || !actualTarget) return
    setDiffTarget({
      current: `${actualTarget}/${item.path}`,
      import: `${importRoot}/${item.path}`,
      item
    })
  }, [importRoot, actualTarget])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!treeContainerRef.current) return
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect.height > 0) {
            setTreeHeight(entry.contentRect.height)
          }
        }
      })
      observer.observe(treeContainerRef.current)
      return () => observer.disconnect()
    }, 100)
    return () => clearTimeout(timer)
  }, [analyzing])

  const onDiffResolve = (action: 'overwrite' | 'skip' | 'merged') => {
    if (!diffTarget) return
    handleDiffResolve(diffTarget.item.path, action)
    setDiffTarget(null)
  }

  if (activeModal !== 'import') return null

  return (
    <Dialog open={activeModal === 'import'} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent hideClose className="max-w-[96vw] w-[96vw] h-[94vh] flex flex-col p-0_gap-0 bg-[#0a0a0a] border-white/5 overflow-hidden shadow-2xl">
        <ImportHeader
          currentSource={currentSource}
          importSource={importSource}
          onClose={handleClose}
        />

        <div className="flex-1 flex overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 bg-[#0a0a0a]">
            {analyzing || error ? (
              <ImportProcessing
                analyzing={analyzing}
                error={error}
                zipProgress={zipProgress}
                scanProgress={scanProgress}
                onClose={handleClose}
              />
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden">
                <ImportToolbar
                  defaultResolution={defaultResolution}
                  updateDefaultResolution={updateDefaultResolution}
                  newCount={newCount}
                  conflictCount={conflicts.length}
                />

                <div ref={treeContainerRef} className="flex-1 overflow-hidden bg-[#080808]">
                  <ImportTree
                    items={items}
                    treeHeight={treeHeight}
                    initialOpenState={initialOpenState}
                    importRoot={importRoot}
                    actualTarget={actualTarget}
                    onOpenDiff={handleOpenDiff}
                    changeAction={changeAction}
                    onHoverImage={onHoverImage}
                  />
                </div>
              </div>
            )}
          </div>

          <ImportSidebar
            conflicts={conflicts}
            analyzing={analyzing}
            items={items}
            onOpenDiff={handleOpenDiff}
            changeAction={changeAction}
            handleImport={handleImport}
          />
        </div>

        <AnimatePresence>
          {diffTarget && (
            <DiffViewer
              currentPath={diffTarget.current}
              importPath={diffTarget.import}
              importRoot={importRoot || undefined}
              relPath={diffTarget.item.path}
              onClose={() => setDiffTarget(null)}
              onResolve={onDiffResolve}
            />
          )}
        </AnimatePresence>

        <ImageHoverPreview
          importPath={hoveredImage?.import || ''}
          importRoot={importRoot || undefined}
          relPath={hoveredImage?.relPath}
          currentPath={hoveredImage?.current || null}
          isVisible={!!hoveredImage}
          x={hoveredImage?.x || 0}
          y={hoveredImage?.y || 0}
        />
      </DialogContent>
    </Dialog>
  )
}

