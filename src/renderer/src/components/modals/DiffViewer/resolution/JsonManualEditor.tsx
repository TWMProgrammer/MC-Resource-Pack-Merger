import { useState } from 'react'
import { MergeBlock, SubConflict } from '../types'
import { ConflictRow } from './ConflictRow'

interface JsonManualEditorProps {
  block: MergeBlock
  onSubChoice: (blockId: number, subKey: string, choice: SubConflict['choice']) => void
  onReorderSub: (blockId: number, subKey: string, direction: 'up' | 'down') => void
  onMoveSub: (blockId: number, fromIndex: number, toIndex: number) => void
}

export const JsonManualEditor = ({ block, onSubChoice, onReorderSub, onMoveSub }: JsonManualEditorProps) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDragIndex(index)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', index.toString())
    const target = e.currentTarget as HTMLElement
    setTimeout(() => target.classList.add('opacity-20'), 0)
  }

  const handleDragEnd = (e: React.DragEvent) => {
    setDragIndex(null)
    const target = e.currentTarget as HTMLElement
    target.classList.remove('opacity-20')
  }

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    if (dragIndex === null || dragIndex === index) return
    onMoveSub(block.id, dragIndex, index)
    setDragIndex(index)
  }

  if (!block.subConflicts) return null

  return (
    <div className="p-4 flex flex-col gap-3 bg-black/40">
      <div className="text-[10px] font-black text-text-primary/40 uppercase tracking-[0.25em] px-3 mb-1 flex items-center gap-4">
        <div className="w-5 flex-none" />
        <div className="w-40 flex-none">VARIABLE</div>
        <div className="flex-1 grid grid-cols-2 gap-4 text-center">
          <span>CURRENT</span>
          <span>INCOMING</span>
        </div>
        <div className="w-[180px] flex-none text-center">RESOLVE</div>
      </div>
      {block.subConflicts.map((sc, idx) => (
        <ConflictRow
          key={sc.key}
          blockId={block.id}
          sc={sc}
          idx={idx}
          dragIndex={dragIndex}
          totalCount={block.subConflicts!.length}
          onSubChoice={onSubChoice}
          onReorderSub={onReorderSub}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragOver={handleDragOver}
        />
      ))}
    </div>
  )
}
