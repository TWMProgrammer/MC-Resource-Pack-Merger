import { useState } from 'react'
import { MergeBlock, SubConflict } from './types'
import { ChevronUp, ChevronDown, GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '../../ui/button'

interface ResolutionBlockProps {
    block: MergeBlock
    onChoice: (id: number, choice: MergeBlock['choice']) => void
    onSubChoice: (blockId: number, subKey: string, choice: SubConflict['choice']) => void
    onReorderSub: (blockId: number, subKey: string, direction: 'up' | 'down') => void
    onMoveSub: (blockId: number, fromIndex: number, toIndex: number) => void
}

export const ResolutionBlock = ({ block, onChoice, onSubChoice, onReorderSub, onMoveSub }: ResolutionBlockProps) => {
    const [dragIndex, setDragIndex] = useState<number | null>(null)

    const isCurrentHighlighted = block.choice === 'current' || block.choice === 'both-current-first' || block.choice === 'both-incoming-first'
    const isIncomingHighlighted = block.choice === 'incoming' || block.choice === 'both-current-first' || block.choice === 'both-incoming-first'

    const handleDragStart = (e: React.DragEvent, index: number) => {
        setDragIndex(index)
        e.dataTransfer.effectAllowed = 'move'
        e.dataTransfer.setData('text/plain', index.toString())

        const target = e.currentTarget as HTMLElement
        setTimeout(() => {
            target.classList.add('opacity-20')
        }, 0)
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

    if (block.type === 'equal') {
        if (block.isJsonBlock) {
            return (
                <div className="px-3 py-1.5 border-l-2 border-white/5 opacity-40 hover:opacity-100 transition-opacity flex items-center gap-2">
                    <span className="text-text-primary/70 font-bold text-[10px] uppercase tracking-wider">{block.key}:</span>
                    <span className="text-text-primary/40 italic text-[11px]">Identical</span>
                </div>
            )
        }
        return <pre className="text-text-primary/30 whitespace-pre-wrap px-3 text-[11px] leading-relaxed py-0.5 font-mono">{block.current}</pre>
    }

    if (block.type === 'addition' || block.type === 'removal') {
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
                                isCurrent
                                    ? "bg-red-500/30 text-red-200 hover:bg-red-500/40"
                                    : "text-text-primary/60 hover:text-text-primary/90 hover:bg-white/5"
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
                                    ? (isAddition
                                        ? "bg-green-500/30 text-green-200 hover:bg-green-500/40"
                                        : "bg-red-500/30 text-red-200 hover:bg-red-500/40")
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
                        isAddition
                            ? (isCurrent ? "text-red-300/60" : "text-green-300/80")
                            : (isIncoming ? "text-red-300/60" : "text-blue-300/80")
                    )}>
                        {JSON.stringify(isAddition ? block.incoming : block.current, null, 2)}
                    </pre>
                </div>
            </div>
        )
    }

    // Conflict block
    return (
        <div className="border border-yellow-500/20 rounded-2xl bg-yellow-500/5 my-8 overflow-hidden shadow-2xl">
            <div className="bg-yellow-500/10 px-5 py-4 flex flex-col gap-4 border-b border-yellow-500/10">
                <div className="flex items-center justify-between">
                    <span className="text-yellow-400 font-black uppercase text-[11px] tracking-[0.2em]">
                        {block.isJsonBlock ? `Property Conflict: ${block.key}` : 'Merge Conflict'}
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
                                    block.choice === 'current'
                                        ? "bg-red-500/20 text-red-100 border border-red-500/30 shadow-[0_0_20px_rgba(239,68,68,0.1)]"
                                        : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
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
                                    block.choice === 'both-current-first'
                                        ? "bg-blue-500/20 text-blue-100 border border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]"
                                        : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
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
                                    block.choice === 'incoming'
                                        ? "bg-green-500/20 text-green-100 border border-green-500/30 shadow-[0_0_20px_rgba(34,197,94,0.1)]"
                                        : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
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
                                    block.choice === 'both-incoming-first'
                                        ? "bg-blue-500/20 text-blue-100 border border-blue-500/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]"
                                        : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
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
                                block.choice === 'manual'
                                    ? "bg-purple-500/20 text-purple-100 border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.1)]"
                                    : "text-text-primary/70 border-white/5 hover:text-text-primary/90 hover:bg-white/5"
                            )}
                        >
                            <div className={cn("w-2 h-2 rounded-full", block.choice === 'manual' ? "bg-purple-400 shadow-[0_0_8px_rgba(168,85,247,0.5)]" : "bg-white/20")} />
                            RESOLVE INDIVIDUALLY
                        </Button>
                    )}
                </div>
            </div>

            {block.choice === 'manual' && block.subConflicts ? (
                <div className="p-4 flex flex-col gap-3 bg-black/40">
                    <div className="text-[10px] font-black text-text-primary/40 uppercase tracking-[0.25em] px-3 mb-1 flex items-center gap-4">
                        <div className="w-5 flex-none" /> {/* Reorder Spacer */}
                        <div className="w-40 flex-none">VARIABLE</div>
                        <div className="flex-1 grid grid-cols-2 gap-4 text-center">
                            <span>CURRENT</span>
                            <span>INCOMING</span>
                        </div>
                        <div className="w-[180px] flex-none text-center">RESOLVE</div>
                    </div>
                    {block.subConflicts.map((sc, idx) => (
                        <div
                            key={sc.key}
                            draggable
                            onDragStart={(e) => handleDragStart(e, idx)}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => handleDragOver(e, idx)}
                            className={cn(
                                "flex items-center gap-4 p-3 rounded-xl border group transition-all cursor-default",
                                sc.type === 'equal' ? "border-white/5 opacity-40 bg-white/5" :
                                    sc.choice === 'current' ? "border-red-500/20 bg-red-500/5 shadow-lg shadow-red-500/5" :
                                        sc.choice === 'incoming' ? "border-green-500/20 bg-green-500/5 shadow-lg shadow-green-500/5" :
                                            sc.choice === 'both' ? "border-blue-500/20 bg-blue-500/5 shadow-lg shadow-blue-500/5" :
                                                "border-white/10 bg-white/5",
                                dragIndex === idx && "opacity-20 border-accent"
                            )}
                        >
                            <div className="flex flex-col gap-0.5 w-5 flex-none items-center">
                                <button
                                    onClick={(e) => { e.stopPropagation(); onReorderSub(block.id, sc.key, 'up'); }}
                                    disabled={idx === 0}
                                    className="text-text-primary/20 hover:text-text-primary/80 disabled:opacity-0 transition-colors p-0.5"
                                >
                                    <ChevronUp size={16} />
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onReorderSub(block.id, sc.key, 'down'); }}
                                    disabled={idx === block.subConflicts!.length - 1}
                                    className="text-text-primary/20 hover:text-text-primary/80 disabled:opacity-0 transition-colors p-0.5"
                                >
                                    <ChevronDown size={16} />
                                </button>
                            </div>

                            <div className="flex items-center gap-3 w-40 flex-none">
                                <div className="p-1.5 text-text-primary/20 group-hover:text-text-primary/60 cursor-grab active:cursor-grabbing transition-colors">
                                    <GripVertical size={16} />
                                </div>
                                <span className="text-text-primary/90 font-extrabold text-xs truncate flex-1 tracking-tight">{sc.key}</span>
                            </div>

                            <div className="flex-1 grid grid-cols-2 gap-4">
                                <div className={cn(
                                    "text-[11px] font-mono p-2 rounded-lg bg-black/60 border border-white/5 truncate h-9 flex items-center transition-colors",
                                    (sc.choice === 'current' || sc.choice === 'both') ? "text-red-200/90 border-red-500/20 bg-red-500/5" : "text-text-primary/50"
                                )}>
                                    {sc.current !== undefined ? JSON.stringify(sc.current) : <span className="italic opacity-20">&lt;empty&gt;</span>}
                                </div>
                                <div className={cn(
                                    "text-[11px] font-mono p-2 rounded-lg bg-black/60 border border-white/5 truncate h-9 flex items-center transition-colors",
                                    (sc.choice === 'incoming' || sc.choice === 'both') ? "text-green-200/90 border-green-500/20 bg-green-500/5" : "text-text-primary/50"
                                )}>
                                    {sc.incoming !== undefined ? JSON.stringify(sc.incoming) : <span className="italic opacity-20">&lt;empty&gt;</span>}
                                </div>
                            </div>

                            <div className="w-[180px] flex-none flex gap-1.5 bg-black/40 p-1.5 rounded-xl border border-white/5">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onSubChoice(block.id, sc.key, 'current')}
                                    className={cn(
                                        "flex-1 h-7 px-1 text-[10px] font-black rounded-lg transition-all active:scale-95",
                                        sc.choice === 'current' ? "bg-red-500/40 text-red-100 shadow-lg shadow-red-500/10" : "text-text-primary/40 hover:text-text-primary/80 hover:bg-white/5"
                                    )}
                                >
                                    CUR
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onSubChoice(block.id, sc.key, 'incoming')}
                                    className={cn(
                                        "flex-1 h-7 px-1 text-[10px] font-black rounded-lg transition-all active:scale-95",
                                        sc.choice === 'incoming' ? "bg-green-500/40 text-green-100 shadow-lg shadow-green-500/10" : "text-text-primary/40 hover:text-text-primary/80 hover:bg-white/5"
                                    )}
                                >
                                    INC
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onSubChoice(block.id, sc.key, 'both')}
                                    className={cn(
                                        "flex-1 h-7 px-1 text-[10px] font-black rounded-lg transition-all active:scale-95",
                                        sc.choice === 'both' ? "bg-blue-500/40 text-blue-100 shadow-lg shadow-blue-500/10" : "text-text-primary/40 hover:text-text-primary/80 hover:bg-white/5"
                                    )}
                                >
                                    BOTH
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="p-6 bg-black/40 font-mono text-[11px] leading-relaxed">
                    <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3 min-w-0">
                            <div className="text-[10px] font-black text-text-primary/40 uppercase tracking-[0.2em] mb-2">CURRENT VERSION</div>
                            <pre className={cn(
                                "p-4 rounded-2xl border transition-all whitespace-pre-wrap break-words shadow-lg",
                                isCurrentHighlighted ? "bg-red-500/10 border-red-500/30 text-red-100/90 shadow-red-500/5" : "bg-white/5 border-white/5 text-text-primary/40"
                            )}>
                                {block.current !== undefined ? (block.isJsonBlock ? JSON.stringify(block.current, null, 2) : block.current) : <span className="italic opacity-30">&lt;missing&gt;</span>}
                            </pre>
                        </div>
                        <div className="space-y-2 min-w-0">
                            <div className="text-[9px] font-bold text-text-primary/60 uppercase tracking-widest mb-2">Incoming Version</div>
                            <pre className={cn(
                                "p-3 rounded-lg border transition-all whitespace-pre-wrap break-words",
                                isIncomingHighlighted ? "bg-green-500/5 border-green-500/20 text-green-200/80" : "bg-white/5 border-white/5 text-text-primary/60"
                            )}>
                                {block.incoming !== undefined ? (block.isJsonBlock ? JSON.stringify(block.incoming, null, 2) : block.incoming) : <span className="italic opacity-30">&lt;missing&gt;</span>}
                            </pre>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}