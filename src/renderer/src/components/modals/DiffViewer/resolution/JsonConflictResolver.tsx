import { MergeBlock } from '../types'
import { cn } from '@/lib/utils'
import { Button } from '../../../ui/button'

interface JsonConflictResolverProps {
  block: MergeBlock
  onChoice: (id: number, choice: MergeBlock['choice']) => void
}

export const JsonConflictResolver = ({ block, onChoice }: JsonConflictResolverProps) => {
  return (
    <div className="bg-yellow-500/10 px-5 py-4 flex flex-col gap-4 border-b border-yellow-500/10">
      <div className="flex items-center justify-between">
        <span className="text-yellow-400 font-black uppercase text-[11px] tracking-[0.2em]">
          Property Conflict: {block.key}
        </span>
      </div>
      <div className="flex flex-col gap-3 bg-black/40 p-3 rounded-2xl border border-white/5">
        <div className="flex items-center gap-3">
          <div className="flex flex-col gap-2 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChoice(block.id, 'current')}
              className={cn(
                "h-10 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-start gap-3 w-full active:scale-[0.98]",
                block.choice === 'current' ? "bg-red-500/20 text-red-100 border border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.1)]" : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
              )}
            >
              <div className={cn("w-2 h-2 rounded-full", block.choice === 'current' ? "bg-red-400 shadow-[0_0_8px_rgba(239,68,68,0.5)]" : "bg-white/20")} />
              KEEP CURRENT
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChoice(block.id, 'both-current-first')}
              className={cn(
                "h-10 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-start gap-3 w-full active:scale-[0.98]",
                block.choice === 'both-current-first' ? "bg-blue-500/20 text-blue-100 border border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]" : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
              )}
            >
              <div className={cn("w-2 h-2 rounded-full", block.choice === 'both-current-first' ? "bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.5)]" : "bg-white/10")} />
              KEEP BOTH (CURRENT FIRST)
            </Button>
          </div>
          <div className="w-px bg-white/10 self-stretch mx-1" />
          <div className="flex flex-col gap-2 flex-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChoice(block.id, 'incoming')}
              className={cn(
                "h-10 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-start gap-3 w-full active:scale-[0.98]",
                block.choice === 'incoming' ? "bg-green-500/20 text-green-100 border border-green-500/30 shadow-[0_0_20px_rgba(34,197,94,0.1)]" : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
              )}
            >
              <div className={cn("w-2 h-2 rounded-full", block.choice === 'incoming' ? "bg-green-400 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-white/20")} />
              ACCEPT INCOMING
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onChoice(block.id, 'both-incoming-first')}
              className={cn(
                "h-10 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-start gap-3 w-full active:scale-[0.98]",
                block.choice === 'both-incoming-first' ? "bg-blue-500/20 text-blue-100 border border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]" : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
              )}
            >
              <div className={cn("w-2 h-2 rounded-full", block.choice === 'both-incoming-first' ? "bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.5)]" : "bg-white/10")} />
              KEEP BOTH (INCOMING FIRST)
            </Button>
          </div>
        </div>
        {block.subConflicts && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChoice(block.id, 'manual')}
            className={cn(
              "h-11 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-3 w-full border active:scale-[0.98]",
              block.choice === 'manual' ? "bg-purple-500/20 text-purple-100 border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.1)]" : "text-text-primary/70 border-white/5 hover:text-text-primary/90 hover:bg-white/5"
            )}
          >
            <div className={cn("w-2 h-2 rounded-full", block.choice === 'manual' ? "bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.5)]" : "bg-white/20")} />
            RESOLVE INDIVIDUALLY
          </Button>
        )}
      </div>
    </div>
  )
}
