import { useState, useRef, useEffect, useMemo } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { X, AlertTriangle, Package, Search, Check, Info, FileCode, Folder, Zap, Layers, Filter } from 'lucide-react'
import { DiffViewer } from '../DiffViewer'
import { Tree } from 'react-arborist'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { motion, AnimatePresence } from 'framer-motion'
import { useImportLogic } from './useImportLogic'
import { ImportNode } from './ImportNode'
import { ImportItem } from './types'
import { getFileIcon } from '../../../utils/fileIcons'
import { ImageHoverPreview } from './ImageHoverPreview'

export const ImportDialog = () => {
  const { activeModal, importSource, sourceQueue } = useAppStore()
  const currentSource = sourceQueue.find(s => s.path === importSource)
  const treeContainerRef = useRef<HTMLDivElement>(null)
  const [treeHeight, setTreeHeight] = useState(600)
  const [diffTarget, setDiffTarget] = useState<{ current: string, import: string, item: ImportItem } | null>(null)
  const [hoveredImage, setHoveredImage] = useState<{ path: string, x: number, y: number } | null>(null)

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

  const handleOpenDiff = (item: ImportItem) => {
    if (!importRoot || !actualTarget) return
    setDiffTarget({
      current: `${actualTarget}/${item.path}`,
      import: `${importRoot}/${item.path}`,
      item
    })
  }

  const onDiffResolve = (action: 'overwrite' | 'skip' | 'merged') => {
    if (!diffTarget) return
    handleDiffResolve(diffTarget.item.path, action)
    setDiffTarget(null)
  }

  if (activeModal !== 'import') return null

  return (
    <Dialog open={activeModal === 'import'} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent hideClose className="max-w-[96vw] w-[96vw] h-[94vh] flex flex-col p-0 gap-0 bg-[#0a0a0a] border-white/5 overflow-hidden shadow-2xl">
        {/* HEADER */}
        <div className="relative flex-shrink-0 overflow-hidden p-6 border-b border-white/5 bg-gradient-to-r from-bg-dark to-bg-darker">
          <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
            <Package size={120} />
          </div>

          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center text-accent shadow-inner border border-accent/20 overflow-hidden">
                {currentSource?.icon ? (
                  <img src={`data:image/png;base64,${currentSource.icon}`} alt="Pack Icon" className="w-full h-full object-cover" />
                ) : (
                  <Package size={24} />
                )}
              </div>
              <div>
                <DialogTitle className="text-2xl font-black tracking-tighter text-white flex items-center gap-2">
                  Importing Pack
                  <Badge variant="outline" className="ml-2 border-accent/30 text-accent bg-accent/5">Analysis</Badge>
                </DialogTitle>
                <p className="text-xs text-text-primary/30 font-medium break-all mt-1 leading-relaxed opacity-80">
                  {importSource}
                </p>
              </div>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="rounded-xl hover:bg-white/5 text-text-primary/40 hover:text-white transition-all active:scale-95"
            >
              <X size={20} />
            </Button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* MAIN CONTENT */}
          <div className="flex-1 flex flex-col min-w-0 bg-[#0a0a0a]">
            {analyzing ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-8">
                <div className="relative">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                    className="w-32 h-32 rounded-full border-4 border-accent/10 border-t-accent shadow-[0_0_40px_rgba(var(--accent-rgb),0.2)]"
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Search className="text-accent animate-pulse" size={32} />
                  </div>
                </div>

                <div className="text-center space-y-4 max-w-sm">
                  <h3 className="text-xl font-black tracking-tight text-white">Processing Pack</h3>
                  <p className="text-sm text-text-primary/40 font-medium">
                    {zipProgress ? `Extracting: ${zipProgress.file}` :
                      scanProgress ? `Scanning: ${scanProgress.file}` :
                        'Preparing files for comparison...'}
                  </p>

                  <div className="space-y-2">
                    <Progress
                      value={zipProgress ? (zipProgress.current / zipProgress.total) * 100 :
                        scanProgress ? (scanProgress.current / scanProgress.total) * 100 : 0}
                      className="h-2 bg-white/5 overflow-hidden rounded-full border border-white/5"
                    />
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-text-primary/30">
                      <span>{zipProgress ? 'Extracting' : 'Scanning'}</span>
                      <span>
                        {zipProgress ? `${zipProgress.current} / ${zipProgress.total}` :
                          scanProgress ? `${scanProgress.current} / ${scanProgress.total}` : '0%'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : error ? (
              <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
                <div className="w-20 h-20 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 mb-6 border border-red-500/20 shadow-lg">
                  <AlertTriangle size={40} />
                </div>
                <h3 className="text-xl font-black tracking-tight text-white mb-2">Analysis Failed</h3>
                <p className="text-sm text-text-primary/40 font-medium max-w-md mb-8">{error}</p>
                <Button
                  onClick={handleClose}
                  className="bg-white/5 hover:bg-white/10 text-white font-bold px-8 rounded-xl border border-white/10"
                >
                  Close Dialog
                </Button>
              </div>
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* TOOLBAR */}
                <div className="h-14 flex-shrink-0 border-b border-white/5 bg-white/[0.02] flex items-center justify-between px-6">
                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <Filter size={14} className="text-text-primary/40" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-text-primary/40">Default Action</span>
                    </div>
                    <RadioGroup
                      value={defaultResolution}
                      onValueChange={(v) => updateDefaultResolution(v as 'skip' | 'overwrite')}
                      className="flex items-center gap-1 bg-black/40 p-1 rounded-lg border border-white/5"
                    >
                      <div className="flex items-center">
                        <RadioGroupItem value="skip" id="skip" className="sr-only" />
                        <Label
                          htmlFor="skip"
                          className={cn(
                            "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all",
                            defaultResolution === 'skip' ? "bg-white/10 text-white shadow-sm" : "text-white/30 hover:text-white/50"
                          )}
                        >
                          Skip All
                        </Label>
                      </div>
                      <div className="flex items-center">
                        <RadioGroupItem value="overwrite" id="overwrite" className="sr-only" />
                        <Label
                          htmlFor="overwrite"
                          className={cn(
                            "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer transition-all",
                            defaultResolution === 'overwrite' ? "bg-yellow-500/20 text-yellow-400 shadow-sm" : "text-white/30 hover:text-white/50"
                          )}
                        >
                          Overwrite All
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-widest">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/5 border border-green-500/10">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-green-500/80">{newCount} New</span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-yellow-500/5 border border-yellow-500/10">
                      <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse" />
                      <span className="text-yellow-500/80">{conflicts.length} Conflicts</span>
                    </div>
                  </div>
                </div>

                {/* TREE AREA */}
                <div ref={treeContainerRef} className="flex-1 overflow-hidden bg-[#080808]">
                  <Tree
                    data={items}
                    idAccessor="id"
                    width="100%"
                    height={treeHeight}
                    indent={24}
                    rowHeight={48}
                    initialOpenState={initialOpenState}
                  >
                    {(props) => (
                      <ImportNode
                        {...props}
                        onOpenDiff={handleOpenDiff}
                        onChangeAction={changeAction}
                        importRoot={importRoot}
                        actualTarget={actualTarget}
                        onHoverImage={(path, x, y) => setHoveredImage(path ? { path, x, y } : null)}
                      />
                    )}
                  </Tree>
                </div>
              </div>
            )}
          </div>

          {/* SIDEBAR / CONFLICTS */}
          <div className="w-96 flex-shrink-0 border-l border-white/5 bg-bg-darker flex flex-col overflow-hidden">
            <div className="p-6 border-b border-white/5 bg-white/[0.02]">
              <h3 className="text-sm font-black tracking-widest uppercase text-white flex items-center gap-2">
                <AlertTriangle size={16} className="text-yellow-500" />
                Conflicts ({conflicts.length})
              </h3>
            </div>

            <ScrollArea className="flex-1">
              <div className="p-4 space-y-2">
                <AnimatePresence mode="popLayout">
                  {conflicts.map((conflict) => (
                    <motion.div
                      layout
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      key={conflict.path}
                      className="group p-3 rounded-lg bg-white/[0.02] border border-white/5 hover:border-yellow-500/30 hover:bg-yellow-500/[0.02] transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="flex-shrink-0">
                            {getFileIcon(conflict.name, false, false, "w-4 h-4 text-yellow-500/50")}
                          </div>
                          <span className="text-[11px] font-bold text-white/80 truncate">
                            {conflict.name}
                          </span>
                        </div>
                        <Badge variant="outline" className="text-[9px] h-4 border-yellow-500/20 text-yellow-500/60 uppercase">
                          Conflict
                        </Badge>
                      </div>

                      <p className="text-[9px] text-text-primary/30 font-medium break-all mb-3 italic leading-relaxed">
                        {conflict.path}
                      </p>

                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDiff(conflict)}
                          className="h-7 flex-1 text-[9px] font-black uppercase tracking-widest bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 rounded-lg border border-yellow-500/10"
                        >
                          Resolve
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => changeAction(conflict.path, 'skip')}
                          className="h-7 w-7 bg-white/5 text-text-primary/40 hover:text-white rounded-lg border border-white/5"
                        >
                          <X size={12} />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>

                {conflicts.length === 0 && !analyzing && (
                  <div className="flex flex-col items-center justify-center py-20 text-center px-6">
                    <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center text-green-500 mb-4 border border-green-500/20">
                      <Check size={20} />
                    </div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-text-primary/30">
                      All conflicts resolved
                    </p>
                  </div>
                )}
              </div>
            </ScrollArea>

            <div className="p-6 border-t border-white/5 bg-white/[0.02]">
              <Button
                disabled={analyzing || conflicts.length > 0 || items.length === 0}
                onClick={handleImport}
                className={cn(
                  "w-full h-12 text-xs font-black uppercase tracking-[0.2em] rounded-lg transition-all shadow-xl active:scale-[0.98]",
                  conflicts.length > 0
                    ? "bg-white/5 text-white/20 border border-white/5 cursor-not-allowed"
                    : "bg-green-600 text-white hover:bg-green-700 shadow-green-600/20 border-t border-white/20"
                )}
              >
                {analyzing ? 'Analyzing...' :
                  conflicts.length > 0 ? `${conflicts.length} Conflicts Left` :
                    'Confirm Merge'}
              </Button>
              {conflicts.length > 0 && (
                <p className="text-[9px] text-center mt-3 font-black uppercase tracking-widest text-yellow-500/50 animate-pulse">
                  Resolve all conflicts to proceed
                </p>
              )}
            </div>
          </div>
        </div>

        {/* MODALS */}
        <AnimatePresence>
          {diffTarget && (
            <DiffViewer
              currentPath={diffTarget.current}
              importPath={diffTarget.import}
              onClose={() => setDiffTarget(null)}
              onResolve={onDiffResolve}
            />
          )}
        </AnimatePresence>

        <ImageHoverPreview
          path={hoveredImage?.path || ''}
          isVisible={!!hoveredImage}
          x={hoveredImage?.x || 0}
          y={hoveredImage?.y || 0}
        />
      </DialogContent>
    </Dialog>
  )
}
