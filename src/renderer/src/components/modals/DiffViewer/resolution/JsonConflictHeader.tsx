import { MergeBlock } from '../types'
import { cn } from '@/lib/utils'
import { Button } from '../../../ui/button'

interface JsonConflictHeaderProps {
  block: MergeBlock
  onChoice: (id: number, choice: MergeBlock['choice']) => void
}

export const JsonConflictHeader = ({ block, onChoice }: JsonConflictHeaderProps) => {
  const isAddition = block.type === 'addition'
  const isCurrent = block.choice === 'current'
  const isIncoming = block.choice === 'incoming'

  return (
    <div className={cn(
      "border rounded-xl my-4 overflow-hidden transition-all shadow-xl",
      isAddition
        ? (isCurrent ? "border-red-500/20 bg-red-500/5" : "border-green-500/20 bg-green-500/5")
        : (isIncoming ? "border-red-500/20 bg-red-500/5" : "border-blue-500/20 bg-blue-500/5")
    )}>
      <div className={cn(
        "px-4 py-3 flex items-center justify-between border-b",
        isAddition
          ? (isCurrent ? "bg-red-500/10 border-red-500/10" : "bg-green-500/10 border-green-500/10")
          : (isIncoming ? "bg-red-500/10 border-red-500/10" : "bg-blue-500/10 border-blue-500/10")
      )}>
        <div className="flex items-center gap-3">
          <span className={cn(
            "font-black uppercase text-[10px] px-2 py-0.5 rounded-lg tracking-widest",
            isAddition
              ? (isCurrent ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400")
              : (isIncoming ? "bg-red-500/20 text-red-400" : "bg-blue-500/20 text-blue-400")
          )}>
            {isAddition ? 'Added' : 'Removed'}
          </span>
          <span className="text-text-primary font-extrabold text-sm tracking-tight">{block.key}</span>
        </div>
        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChoice(block.id, 'current')}
            className={cn(
              "h-8 text-[11px] px-4 rounded-xl font-bold transition-all active:scale-95",
              isCurrent ? "bg-red-500/30 text-red-200 hover:bg-red-500/40" : "text-text-primary/60 hover:text-text-primary/90 hover:bg-white/5"
            )}
          >
            {isAddition ? 'DISCARD' : 'KEEP'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChoice(block.id, 'incoming')}
            className={cn(
              "h-8 text-[11px] px-4 rounded-xl font-bold transition-all active:scale-95",
              isIncoming
                ? (isAddition ? "bg-green-500/30 text-green-200 hover:bg-green-500/40" : "bg-red-500/30 text-red-200 hover:bg-red-500/40")
                : "text-text-primary/60 hover:text-text-primary/90 hover:bg-white/5"
            )}
          >
            {isAddition ? 'INCLUDE' : 'REMOVE'}
          </Button>
        </div>
      </div>
      <div className="p-4 bg-black/40">
        <pre className={cn(
          "text-[11px] leading-relaxed whitespace-pre-wrap break-all font-mono",
          isAddition ? (isCurrent ? "text-red-300/60" : "text-green-300/80") : (isIncoming ? "text-red-300/60" : "text-blue-300/80")
        )}>
          {JSON.stringify(isAddition ? block.incoming : block.current, null, 2)}
        </pre>
      </div>
    </div>
  )
}
