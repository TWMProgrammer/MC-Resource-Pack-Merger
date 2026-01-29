import { useEffect, useState, useMemo, useRef } from 'react'
import { Save } from 'lucide-react'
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
      <DialogContent hideClose className="max-w-7xl h-[90vh] flex flex-col p-0 gap-0 bg-bg-dark border-white/10 overflow-hidden">
        {/* HEADER */}
        <div className="h-14 border-b border-white/5 flex items-center justify-between px-4 bg-bg-darker">
          <div>
            <h2 className="font-bold text-text-primary text-lg leading-tight">Resolve Conflict</h2>
            <p className="text-[10px] text-text-primary/40 font-mono">{currentPath.split(/[/\\]/).pop()}</p>
          </div>
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-hidden bg-bg-dark relative">
          {error ? (
            <div className="p-8 text-red-400">Error: {error}</div>
          ) : fileType === 'text' ? (
            <div className="flex h-full">
              {/* Left: Resolution Controls */}
              <div
                ref={leftScrollRef}
                onScroll={() => handleScroll('left')}
                className="flex-1 overflow-y-auto font-mono text-sm border-r border-white/5"
              >
                <div className="mb-4 flex items-center justify-between sticky top-0 bg-bg-dark/95 backdrop-blur-sm pb-2 border-b border-white/5 z-10 px-4 pt-4">
                  <div className="text-[10px] font-bold text-text-primary/30 uppercase tracking-wider">
                    Resolution Controls
                  </div>
                  {isJson && blocks.some(b => b.type === 'addition' || b.type === 'removal') && !blocks.some(b => b.type === 'conflict') && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setBlocks(blocks.map(b => ({ ...b, choice: b.type === 'addition' ? 'incoming' : 'current' })))}
                      className="h-6 text-[10px] bg-green-500/10 text-green-400 border-green-500/20 hover:bg-green-500/20"
                    >
                      Accept All Changes
                    </Button>
                  )}
                </div>

                <div className="px-4 pb-4">
                  {isJson && !blocks.some(b => b.type === 'conflict') && blocks.some(b => b.type === 'addition' || b.type === 'removal') && (
                    <div className="mb-6 p-3 bg-blue-500/5 border border-blue-500/10 rounded-md text-[11px] text-blue-300/80 flex items-center gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                      <div>
                        <p className="font-bold text-blue-300">No actual conflicts found.</p>
                        <p className="opacity-70">These are only additions and removals that don't overlap. You can safely merge them.</p>
                      </div>
                    </div>
                  )}

                  {blocks.map((block) => (
                    <div key={block.id} className="mb-1">
                      <ResolutionBlock
                        block={block}
                        onChoice={handleChoice}
                        onSubChoice={handleSubChoice}
                        onReorderSub={handleReorderSub}
                        onMoveSub={handleMoveSub}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Live Preview */}
              <div
                ref={rightScrollRef}
                onScroll={() => handleScroll('right')}
                className="flex-1 overflow-y-auto bg-bg-darker/30 font-mono text-sm"
              >
                <div className="mb-4 text-[10px] font-bold text-text-primary/30 uppercase tracking-wider sticky top-0 bg-bg-dark/95 backdrop-blur-sm pb-2 border-b border-white/5 z-10 px-4 pt-4">
                  Resulting File Preview
                </div>
                <div className="px-4 pb-4">
                  <pre className="text-text-primary/70 whitespace-pre-wrap text-[12px] leading-relaxed">{previewContent}</pre>
                </div>
              </div>
            </div>
          ) : fileType === 'image' ? (
            <div className="flex h-full">
              <div className="flex-1 flex flex-col items-center justify-center border-r border-white/5 p-4 bg-bg-darker/20">
                <h3 className="mb-4 text-text-primary/40 text-[10px] font-bold uppercase tracking-wider">Current File (~{currentSize} bytes)</h3>
                <div className="relative border border-white/10 bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAAXNSR0IArs4c6QAAACpJREFUKFNjMq6995+BAsC49t5/YuWjAlA0IwP//v1jYARxCcO41E+1AAADxR55+2X14AAAAABJRU5ErkJggg==')]">
                  {currentImgData ? (
                    <img src={currentImgData} className="max-w-[400px] max-h-[400px] object-contain shadow-2xl" />
                  ) : (
                    <div className="p-8 text-text-primary/20 italic text-xs">Image Preview Not Available</div>
                  )}
                </div>
              </div>
              <div className="flex-1 flex flex-col items-center justify-center p-4 bg-bg-darker/40">
                <h3 className="mb-4 text-text-primary/40 text-[10px] font-bold uppercase tracking-wider">Incoming File (~{importSize} bytes)</h3>
                <div className="relative border border-white/10 bg-[url('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAAXNSR0IArs4c6QAAACpJREFUKFNjMq6995+BAsC49t5/YuWjAlA0IwP//v1jYARxCcO41E+1AAADxR55+2X14AAAAABJRU5ErkJggg==')]">
                  {importImgData ? (
                    <img src={importImgData} className="max-w-[400px] max-h-[400px] object-contain shadow-2xl" />
                  ) : (
                    <div className="p-8 text-text-primary/20 italic text-xs">Image Preview Not Available</div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-text-primary/40">
              <p className="text-lg mb-4 font-bold">Binary / Unknown File Type</p>
              <div className="grid grid-cols-2 gap-8 text-center">
                <div className="p-6 bg-white/5 rounded-lg border border-white/5">
                  <div className="font-bold text-text-primary text-sm mb-1">Current</div>
                  <div className="text-xs">{currentSize} bytes</div>
                </div>
                <div className="p-6 bg-white/5 rounded-lg border border-white/5">
                  <div className="font-bold text-text-primary text-sm mb-1">Incoming</div>
                  <div className="text-xs">{importSize} bytes</div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="h-16 border-t border-white/5 bg-bg-darker flex items-center justify-between px-4">
          <Button variant="ghost" onClick={onClose} className="text-text-primary/50 hover:text-text-primary">
            Go Back
          </Button>

          <div className="flex items-center gap-4">
            <div className="text-xs text-text-primary/40 italic">
              {fileType === 'text' ? 'Review all conflicts above and choose which version to keep.' : 'Choose an action for this file.'}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => handleSimpleResolve('skip')}
                className="h-9 px-4 rounded-md bg-white hover:bg-white/90 text-black font-bold text-sm transition-colors"
              >
                Keep Current (Skip)
              </button>
              <button
                onClick={() => handleSimpleResolve('overwrite')}
                className="h-9 px-4 rounded-md bg-white hover:bg-white/90 text-black font-bold text-sm transition-colors"
              >
                Use New (Overwrite)
              </button>
              {fileType === 'text' && (
                <Button size="sm" onClick={handleSave} className="h-9 px-4 bg-accent hover:bg-accent/80 text-black font-bold flex items-center gap-2">
                  <Save size={14} /> Save Merge
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
