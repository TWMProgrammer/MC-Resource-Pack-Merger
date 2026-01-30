import { MergeBlock, SubConflict } from '../types'
import { JsonConflictHeader } from './JsonConflictHeader'
import { JsonConflictResolver } from './JsonConflictResolver'
import { JsonManualEditor } from './JsonManualEditor'

interface JsonResolutionProps {
  block: MergeBlock
  onChoice: (id: number, choice: MergeBlock['choice']) => void
  onSubChoice: (blockId: number, subKey: string, choice: SubConflict['choice']) => void
  onReorderSub: (blockId: number, subKey: string, direction: 'up' | 'down') => void
  onMoveSub: (blockId: number, fromIndex: number, toIndex: number) => void
}

export const JsonResolution = ({ 
  block, 
  onChoice, 
  onSubChoice, 
  onReorderSub, 
  onMoveSub 
}: JsonResolutionProps) => {
  if (block.type === 'equal') {
    return (
      <div className="px-3 py-1.5 border-l-2 border-white/5 opacity-40 hover:opacity-100 transition-opacity flex items-center gap-2">
        <span className="text-text-primary/70 font-bold text-[10px] uppercase tracking-wider">{block.key}:</span>
        <span className="text-text-primary/40 italic text-[11px]">Identical</span>
      </div>
    )
  }

  if (block.type === 'addition' || block.type === 'removal') {
    return <JsonConflictHeader block={block} onChoice={onChoice} />
  }

  return (
    <div className="border border-yellow-500/20 rounded-2xl bg-yellow-500/5 my-8 overflow-hidden shadow-2xl">
      <JsonConflictResolver block={block} onChoice={onChoice} />
      {block.choice === 'manual' && (
        <JsonManualEditor 
          block={block} 
          onSubChoice={onSubChoice} 
          onReorderSub={onReorderSub} 
          onMoveSub={onMoveSub} 
        />
      )}
    </div>
  )
}
