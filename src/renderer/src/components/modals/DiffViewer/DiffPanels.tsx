import { AlertTriangle, FileCode } from 'lucide-react'
import { Button } from '../../ui/button'
import { MergeBlock, FileType, SubConflict } from './types'
import { RefObject } from 'react'
import { JsonResolution } from './resolution/JsonResolution'
import { TextResolution } from './resolution/TextResolution'

interface DiffPanelsProps {
  error: string | null
  fileType: FileType
  isJson: boolean
  blocks: MergeBlock[]
  setBlocks: (blocks: MergeBlock[]) => void
  previewContent: string
  currentSize: number
  importSize: number
  currentImgData: string | null
  importImgData: string | null
  leftScrollRef: RefObject<HTMLDivElement>
  rightScrollRef: RefObject<HTMLDivElement>
  handleScroll: (source: 'left' | 'right') => void
  handleChoice: (id: number, choice: MergeBlock['choice']) => void
  handleSubChoice: (blockId: number, key: string, choice: SubConflict['choice']) => void
  handleMoveSub: (blockId: number, fromIndex: number, toIndex: number) => void
  handleReorderSub: (blockId: number, key: string, direction: 'up' | 'down') => void
}

export const DiffPanels = ({
  error,
  fileType,
  isJson,
  blocks,
  setBlocks,
  previewContent,
  currentSize,
  importSize,
  currentImgData,
  importImgData,
  leftScrollRef,
  rightScrollRef,
  handleScroll,
  handleChoice,
  handleSubChoice,
  handleMoveSub,
  handleReorderSub
}: DiffPanelsProps) => {
  if (error) {
    return (
      <div className="p-12 flex flex-col items-center justify-center h-full text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 mb-6 border border-red-500/10">
          <AlertTriangle size={32} />
        </div>
        <h3 className="text-xl font-bold text-text-primary mb-2">Failed to load diff</h3>
        <p className="text-sm text-text-primary/40 max-w-md">{error}</p>
      </div>
    )
  }

  if (fileType === 'text') {
    return (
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
                block.isJsonBlock ? (
                  <JsonResolution
                    key={block.id}
                    block={block}
                    onChoice={handleChoice}
                    onSubChoice={handleSubChoice}
                    onReorderSub={handleReorderSub}
                    onMoveSub={handleMoveSub}
                  />
                ) : (
                  <TextResolution
                    key={block.id}
                    block={block}
                    onChoice={handleChoice}
                  />
                )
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
    )
  }

  if (fileType === 'image') {
    return (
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
    )
  }

  return (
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
  )
}
