import { MergeBlock } from '../types'
import { cn } from '@/lib/utils'
import { Button } from '../../../ui/button'

interface TextResolutionProps {
    block: MergeBlock
    onChoice: (id: number, choice: MergeBlock['choice']) => void
}

export const TextResolution = ({ block, onChoice }: TextResolutionProps) => {
    if (block.type === 'equal') {
        return <pre className="text-text-primary/30 whitespace-pre-wrap px-3 text-[11px] leading-relaxed py-0.5 font-mono">{block.current}</pre>
    }

    const isCurrent = block.choice === 'current'
    const isIncoming = block.choice === 'incoming'
    const isBothCurrentFirst = block.choice === 'both-current-first'
    const isBothIncomingFirst = block.choice === 'both-incoming-first'

    return (
        <div className="border border-yellow-500/20 rounded-2xl bg-yellow-500/5 my-8 overflow-hidden shadow-2xl">
            <div className="bg-yellow-500/10 px-5 py-4 flex flex-col gap-4 border-b border-yellow-500/10">
                <div className="flex items-center justify-between">
                    <span className="text-yellow-400 font-black uppercase text-[11px] tracking-[0.2em]">
                        Merge Conflict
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
                                    isCurrent ? "bg-red-500/20 text-red-100 border border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.1)]" : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
                                )}
                            >
                                <div className={cn("w-2 h-2 rounded-full", isCurrent ? "bg-red-400 shadow-[0_0_8px_rgba(239,68,68,0.5)]" : "bg-white/20")} />
                                KEEP CURRENT
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onChoice(block.id, 'both-current-first')}
                                className={cn(
                                    "h-10 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-start gap-3 w-full active:scale-[0.98]",
                                    isBothCurrentFirst ? "bg-blue-500/20 text-blue-100 border border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]" : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
                                )}
                            >
                                <div className={cn("w-2 h-2 rounded-full", isBothCurrentFirst ? "bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.5)]" : "bg-white/10")} />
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
                                    isIncoming ? "bg-green-500/20 text-green-100 border border-green-500/30 shadow-[0_0_20px_rgba(34,197,94,0.1)]" : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
                                )}
                            >
                                <div className={cn("w-2 h-2 rounded-full", isIncoming ? "bg-green-400 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-white/20")} />
                                ACCEPT INCOMING
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onChoice(block.id, 'both-incoming-first')}
                                className={cn(
                                    "h-10 px-4 rounded-xl text-[11px] font-black transition-all flex items-center justify-start gap-3 w-full active:scale-[0.98]",
                                    isBothIncomingFirst ? "bg-blue-500/20 text-blue-100 border border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]" : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
                                )}
                            >
                                <div className={cn("w-2 h-2 rounded-full", isBothIncomingFirst ? "bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.5)]" : "bg-white/10")} />
                                KEEP BOTH (INCOMING FIRST)
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-px bg-white/5 border-t border-white/5">
                <div className="p-4 bg-black/40">
                    <div className="text-[10px] font-black text-text-primary/30 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-red-400/40" />
                        Current
                    </div>
                    <pre className="text-[11px] leading-relaxed whitespace-pre-wrap break-all font-mono text-red-200/60">
                        {block.current}
                    </pre>
                </div>
                <div className="p-4 bg-black/20">
                    <div className="text-[10px] font-black text-text-primary/30 uppercase tracking-widest mb-2 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-green-400/40" />
                        Incoming
                    </div>
                    <pre className="text-[11px] leading-relaxed whitespace-pre-wrap break-all font-mono text-green-200/80">
                        {block.incoming}
                    </pre>
                </div>
            </div>
        </div>
    )
}
