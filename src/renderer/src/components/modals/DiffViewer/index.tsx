import { useEffect, useState, useMemo, useRef } from 'react'
import { Save, AlertTriangle, FileCode } from 'lucide-react'
import * as Diff from 'diff'
import { DiffViewerProps, MergeBlock, FileType, SubConflict } from './types'
import { logicalJsonDiff, getJoinedContent } from './utils'
import { ResolutionBlock } from './ResolutionBlock'
import { Dialog, DialogContent } from '../../ui/dialog'
import { Button } from '../../ui/button'
import { ScrollArea } from '../../ui/scroll-area'
import { cn } from '@/lib/utils'

export const DiffViewer = ({ currentPath, importPath, onClose, onResolve }: DiffViewerProps) => {
  const [loading, setLoading] = useState(true)
  const [blocks, setBlocks] = useState<MergeBlock[]>([])
  const [fileType, setFileType] = useState<FileType>('text')
  const [error, setError] = useState<string | null>(null)

  const leftScrollRef = useRef<HTMLDivElement>(null)
  const rightScrollRef = useRef<HTMLDivElement>(null)
  const isSyncingRef = useRef(false)

  const handleScroll = (source: 'left' | 'right') => {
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
  }

  const [isJson, setIsJson] = useState(false)

  // For images/binary
  const [currentSize, setCurrentSize] = useState(0)
  const [importSize, setImportSize] = useState(0)
  const [currentImgData, setCurrentImgData] = useState<string | null>(null)
  const [importImgData, setImportImgData] = useState<string | null>(null)

  useEffect(() => {
    const lowPath = currentPath.toLowerCase()
    setIsJson(
      lowPath.endsWith('.json') ||
      lowPath.endsWith('.mcmeta') ||
      lowPath.endsWith('.model') ||
      lowPath.endsWith('.jpm')
    )
    loadContent()
  }, [currentPath, importPath])

  const loadContent = async () => {
    setLoading(true)
    setError(null)

    try {
      const ext = currentPath.split('.').pop()?.toLowerCase()
      const isImage = ['png', 'jpg', 'jpeg', 'tga', 'gif'].includes(ext || '')

      if (isImage) {
        setFileType('image')
        const cContent = await window.api.readFile(currentPath, 'binary')
        const iContent = await window.api.readFile(importPath, 'binary')

        setCurrentSize(Math.round(cContent.length * 0.75))
        setImportSize(Math.round(iContent.length * 0.75))

        setCurrentImgData(`data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${cContent}`)
        setImportImgData(`data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${iContent}`)
      } else {
        try {
          let cContent = await window.api.readFile(currentPath, 'text')
          let iContent = await window.api.readFile(importPath, 'text')

          // Try to parse as JSON regardless of extension if it looks like it might be JSON
          // or if the extension says it is.
          let cObj, iObj;
          let parseSuccess = false;
          try {
            cObj = JSON.parse(cContent)
            iObj = JSON.parse(iContent)
            parseSuccess = true;
            setIsJson(true)
          } catch (e) {
            // Not both are JSON, or parsing failed
          }

          if (parseSuccess && cObj && iObj) {
            try {
              const logicalBlocks = logicalJsonDiff(cObj, iObj)
              if (logicalBlocks) {
                setBlocks(logicalBlocks)
                setFileType('text')
                setLoading(false)
                return
              }

              cContent = JSON.stringify(cObj, null, 2)
              iContent = JSON.stringify(iObj, null, 2)
            } catch (e) {
              console.warn('Failed to process JSON for diff, showing raw text:', e)
            }
          }

          const diff = Diff.diffLines(cContent, iContent)
          const mergedBlocks: MergeBlock[] = []
          let id = 0
          let currentConflict: MergeBlock | null = null

          diff.forEach(part => {
            if (part.added) {
              if (currentConflict) {
                currentConflict.incoming = part.value
                mergedBlocks.push(currentConflict)
                currentConflict = null
              } else {
                mergedBlocks.push({
                  id: id++,
                  type: 'conflict',
                  current: '',
                  incoming: part.value,
                  choice: 'incoming'
                })
              }
            } else if (part.removed) {
              if (currentConflict) mergedBlocks.push(currentConflict)
              currentConflict = {
                id: id++,
                type: 'conflict',
                current: part.value,
                incoming: '',
                choice: 'current'
              }
            } else {
              if (currentConflict) {
                mergedBlocks.push(currentConflict)
                currentConflict = null
              }
              mergedBlocks.push({
                id: id++,
                type: 'equal',
                current: part.value
              })
            }
          })
          if (currentConflict) mergedBlocks.push(currentConflict)

          setBlocks(mergedBlocks)
          setFileType('text')
        } catch (e) {
          setFileType('binary')
          const cContent = await window.api.readFile(currentPath, 'binary')
          const iContent = await window.api.readFile(importPath, 'binary')
          setCurrentSize(cContent.length)
          setImportSize(iContent.length)
        }
      }
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }

  const handleChoice = (id: number, choice: MergeBlock['choice']) => {
    if (!choice) return
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, choice } : b))
  }

  const handleSubChoice = (blockId: number, subKey: string, choice: SubConflict['choice']) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId || !b.subConflicts) return b
      return {
        ...b,
        choice: 'manual',
        subConflicts: b.subConflicts.map(sc => sc.key === subKey ? { ...sc, choice } : sc)
      }
    }))
  }

  const handleMoveSub = (blockId: number, fromIndex: number, toIndex: number) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId || !b.subConflicts) return b
      const newSub = [...b.subConflicts]
      const [removed] = newSub.splice(fromIndex, 1)
      newSub.splice(toIndex, 0, removed)
      return { ...b, choice: 'manual', subConflicts: newSub }
    }))
  }

  const handleReorderSub = (blockId: number, subKey: string, direction: 'up' | 'down') => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId || !b.subConflicts) return b
      const index = b.subConflicts.findIndex(sc => sc.key === subKey)
      if (index === -1) return b

      const newSub = [...b.subConflicts]
      if (direction === 'up' && index > 0) {
        [newSub[index], newSub[index - 1]] = [newSub[index - 1], newSub[index]]
      } else if (direction === 'down' && index < newSub.length - 1) {
        [newSub[index], newSub[index + 1]] = [newSub[index + 1], newSub[index]]
      } else {
        return b
      }

      return { ...b, choice: 'manual', subConflicts: newSub }
    }))
  }

  const handleSave = async () => {
    if (fileType !== 'text') return
    const finalContent = getJoinedContent(blocks, fileType, isJson)
    try {
      await window.api.writeFile(currentPath, finalContent)
      onResolve('merged')
    } catch (e) {
      alert('Failed to save file: ' + e)
    }
  }

  const handleSimpleResolve = (action: 'overwrite' | 'skip') => {
    onResolve(action)
  }

  const previewContent = useMemo(() => {
    return getJoinedContent(blocks, fileType, isJson)
  }, [blocks, fileType, isJson])

  if (loading) return <div className="p-8 text-white">Loading diff...</div>

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent hideClose className="max-w-7xl h-[90vh] flex flex-col p-0 gap-0 bg-[#0a0a0a] border-white/5 overflow-hidden shadow-2xl rounded-2xl">
        {/* HEADER */}
        <div className="relative flex-shrink-0 overflow-hidden p-6 border-b border-white/5 bg-gradient-to-r from-bg-dark to-bg-darker">
          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center text-yellow-500 shadow-inner border border-yellow-500/10">
                <AlertTriangle size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-text-primary tracking-tight">Resolve Conflict</h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-text-primary/40 font-mono bg-white/5 px-2 py-0.5 rounded border border-white/5">
                    {currentPath.split(/[/\\]/).pop()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end mr-4">
                <span className="text-[10px] text-text-primary/30 uppercase font-bold tracking-widest mb-1">File Type</span>
                <span className="text-[10px] text-text-primary/60 font-medium uppercase tracking-wider bg-white/5 px-2 py-0.5 rounded border border-white/5">
                  {fileType}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-hidden bg-[#0a0a0a] relative">
          {error ? (
            <div className="p-12 flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 mb-6 border border-red-500/10">
                <AlertTriangle size={32} />
              </div>
              <h3 className="text-xl font-bold text-text-primary mb-2">Failed to load diff</h3>
              <p className="text-sm text-text-primary/40 max-w-md">{error}</p>
            </div>
          ) : fileType === 'text' ? (
            <div className="flex h-full">
              {/* Left: Resolution Controls */}
              <div
                ref={leftScrollRef}
                onScroll={() => handleScroll('left')}
                className="flex-1 overflow-y-auto font-mono text-sm border-r border-white/5 bg-black/20"
              >
                <div className="mb-4 flex items-center justify-between sticky top-0 bg-[#0a0a0a]/95 backdrop-blur-md pb-4 border-b border-white/5 z-10 px-6 pt-6">
                  <div className="text-[10px] font-extrabold text-text-primary/30 uppercase tracking-[0.2em]">
                    Resolution Controls
                  </div>
                  {isJson && blocks.some(b => b.type === 'addition' || b.type === 'removal') && !blocks.some(b => b.type === 'conflict') && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setBlocks(blocks.map(b => ({ ...b, choice: b.type === 'addition' ? 'incoming' : 'current' })))}
                      className="h-8 text-[10px] font-bold bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20 rounded-lg px-3 transition-all"
                    >
                      ACCEPT ALL CHANGES
                    </Button>
                  )}
                </div>

                <div className="px-6 pb-6">
                  {isJson && !blocks.some(b => b.type === 'conflict') && blocks.some(b => b.type === 'addition' || b.type === 'removal') && (
                    <div className="mb-6 p-4 bg-accent/5 border border-accent/10 rounded-xl text-[11px] text-accent/80 flex items-center gap-4">
                      <div className="w-2 h-2 rounded-full bg-accent animate-pulse shadow-[0_0_8px_rgba(var(--accent),0.5)]" />
                      <div>
                        <p className="font-bold text-accent uppercase tracking-wider mb-0.5">No direct conflicts</p>
                        <p className="opacity-70">These are only additions and removals that don't overlap. You can safely merge them.</p>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    {blocks.map((block) => (
                      <ResolutionBlock
                        key={block.id}
                        block={block}
                        onChoice={handleChoice}
                        onSubChoice={handleSubChoice}
                        onReorderSub={handleReorderSub}
                        onMoveSub={handleMoveSub}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Live Preview */}
              <div
                ref={rightScrollRef}
                onScroll={() => handleScroll('right')}
                className="flex-1 overflow-y-auto bg-black/40 font-mono text-sm"
              >
                <div className="mb-4 text-[10px] font-extrabold text-text-primary/30 uppercase tracking-[0.2em] sticky top-0 bg-[#0a0a0a]/95 backdrop-blur-md pb-4 border-b border-white/5 z-10 px-6 pt-6">
                  Resulting File Preview
                </div>
                <div className="px-6 pb-6">
                  <pre className="text-text-primary/60 whitespace-pre-wrap text-[12px] leading-relaxed selection:bg-accent/30 selection:text-white">{previewContent}</pre>
                </div>
              </div>
            </div>
          ) : fileType === 'image' ? (
            <div className="flex h-full">
              <div className="flex-1 flex flex-col items-center justify-center border-r border-white/5 p-8 bg-black/20">
                <div className="mb-6 text-center">
                  <h3 className="text-text-primary/40 text-[10px] font-extrabold uppercase tracking-[0.2em] mb-1">Current File</h3>
                  <p className="text-[10px] text-text-primary/20 font-mono">~{currentSize.toLocaleString()} BYTES</p>
                </div>
                <div className="relative p-2 rounded-xl bg-white/5 border border-white/5 shadow-2xl">
                  <div className="rounded-lg overflow-hidden bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAAXNSR0IArs4c6QAAACpJREFUKFNjMq6995+BAsC49t5/YuWjAlA0IwP//v1jYARxCcO41E+1AAADxR55+2X14AAAAABJRU5ErkJggg==')]">
                    {currentImgData ? (
                      <img src={currentImgData} className="max-w-full max-h-[50vh] object-contain" />
                    ) : (
                      <div className="p-12 text-text-primary/20 italic text-xs">Image Preview Not Available</div>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-black/40">
                <div className="mb-6 text-center">
                  <h3 className="text-accent text-[10px] font-extrabold uppercase tracking-[0.2em] mb-1">Incoming File</h3>
                  <p className="text-[10px] text-accent/40 font-mono">~{importSize.toLocaleString()} BYTES</p>
                </div>
                <div className="relative p-2 rounded-xl bg-accent/5 border border-accent/10 shadow-2xl shadow-accent/5">
                  <div className="rounded-lg overflow-hidden bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAAXNSR0IArs4c6QAAACpJREFUKFNjMq6995+BAsC49t5/YuWjAlA0IwP//v1jYARxCcO41E+1AAADxR55+2X14AAAAABJRU5ErkJggg==')]">
                    {importImgData ? (
                      <img src={importImgData} className="max-w-full max-h-[50vh] object-contain" />
                    ) : (
                      <div className="p-12 text-text-primary/20 italic text-xs">Image Preview Not Available</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-text-primary/40 p-12">
              <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center mb-6 border border-white/5">
                <FileCode size={40} className="opacity-20" />
              </div>
              <p className="text-xl font-bold text-text-primary mb-2">Binary / Unknown File Type</p>
              <p className="text-sm text-text-primary/30 mb-10">This file type cannot be previewed or merged logically.</p>

              <div className="grid grid-cols-2 gap-6 w-full max-w-md">
                <div className="p-6 bg-white/5 rounded-2xl border border-white/5 text-center">
                  <div className="font-extrabold text-[10px] text-text-primary/30 uppercase tracking-widest mb-2">Current</div>
                  <div className="text-lg font-bold text-text-primary">{currentSize.toLocaleString()} <span className="text-[10px] opacity-40">B</span></div>
                </div>
                <div className="p-6 bg-accent/5 rounded-2xl border border-accent/10 text-center">
                  <div className="font-extrabold text-[10px] text-accent/40 uppercase tracking-widest mb-2">Incoming</div>
                  <div className="text-lg font-bold text-accent">{importSize.toLocaleString()} <span className="text-[10px] opacity-40">B</span></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="h-20 border-t border-white/5 bg-bg-darker flex items-center justify-between px-8">
          <Button
            variant="ghost"
            onClick={onClose}
            className="text-text-primary/40 hover:text-text-primary hover:bg-white/5 font-bold rounded-xl h-11 px-6 transition-all"
          >
            Go Back
          </Button>

          <div className="flex items-center gap-6">
            <div className="text-right hidden md:block">
              <p className="text-[10px] text-text-primary/30 uppercase font-bold tracking-widest">Conflict Resolution</p>
              <p className="text-[11px] text-text-primary/50 italic">
                {fileType === 'text' ? 'Review blocks and choose versions' : 'Choose which file to keep'}
              </p>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => handleSimpleResolve('skip')}
                className="h-11 px-6 rounded-xl bg-white/5 border-white/10 hover:bg-white hover:text-black hover:border-white text-text-primary font-bold transition-all"
              >
                Keep Current
              </Button>
              <Button
                variant="outline"
                onClick={() => handleSimpleResolve('overwrite')}
                className="h-11 px-6 rounded-xl bg-white/5 border-white/10 hover:bg-white hover:text-black hover:border-white text-text-primary font-bold transition-all"
              >
                Use Incoming
              </Button>
              {fileType === 'text' && (
                <Button
                  onClick={handleSave}
                  className="h-11 px-8 bg-accent hover:bg-green-600 hover:text-white text-black font-extrabold rounded-xl transition-all active:scale-95 shadow-lg shadow-accent/10 flex items-center gap-2"
                >
                  <Save size={18} /> SAVE MERGE
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
