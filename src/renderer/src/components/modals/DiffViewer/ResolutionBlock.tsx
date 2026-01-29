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
                <div className="px-3 py-1.5 border-l-2 border-white/5 opacity-40 hover:opacity-100 transition-opacity">
                    <span className="text-text-primary/70 font-bold text-[10px] uppercase tracking-wider mr-2">{block.key}:</span>
                    <span className="text-text-primary/50 italic text-[11px]">Identical</span>
                </div>
            )
        }
        return <pre className="text-text-primary/30 whitespace-pre-wrap px-3 text-[11px] leading-relaxed py-0.5">{block.current}</pre>
    }

    if (block.type === 'addition' || block.type === 'removal') {
        const isAddition = block.type === 'addition'
        const isCurrent = block.choice === 'current'
        const isIncoming = block.choice === 'incoming'

        return (
            <div className={cn(
                "border rounded-md my-3 overflow-hidden transition-all shadow-sm",
                isAddition
                    ? (isCurrent ? "border-red-500/20 bg-red-500/5" : "border-green-500/20 bg-green-500/5")
                    : (isIncoming ? "border-red-500/20 bg-red-500/5" : "border-blue-500/20 bg-blue-500/5")
            )}>
                <div className={cn(
                    "px-3 py-2 flex items-center justify-between border-b",
                    isAddition
                        ? (isCurrent ? "bg-red-500/10 border-red-500/10" : "bg-green-500/10 border-green-500/10")
                        : (isIncoming ? "bg-red-500/10 border-red-500/10" : "bg-blue-500/10 border-blue-500/10")
                )}>
                    <div className="flex items-center gap-2">
                        <span className={cn(
                            "font-bold uppercase text-[9px] px-1.5 py-0.5 rounded tracking-wider",
                            isAddition
                                ? (isCurrent ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400")
                                : (isIncoming ? "bg-red-500/20 text-red-400" : "bg-blue-500/20 text-blue-400")
                        )}>
                            {isAddition ? 'Added' : 'Removed'}
                        </span>
                        <span className="text-text-primary font-bold text-xs tracking-tight">{block.key}</span>
                    </div>
                    <div className="flex gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onChoice(block.id, 'current')}
                            className={cn(
                                "h-6 text-[10px] px-2 rounded-md transition-all",
                                isCurrent
                                    ? "bg-red-500/20 text-red-300 hover:bg-red-500/30"
                                    : "text-text-primary/60 hover:text-text-primary/80 hover:bg-white/5"
                            )}
                        >
                            {isAddition ? 'Discard' : 'Keep'}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onChoice(block.id, 'incoming')}
                            className={cn(
                                "h-6 text-[10px] px-2 rounded-md transition-all",
                                isIncoming
                                    ? (isAddition
                                        ? "bg-green-500/20 text-green-300 hover:bg-green-500/30"
                                        : "bg-red-500/20 text-red-300 hover:bg-red-500/30")
                                    : "text-text-primary/60 hover:text-text-primary/80 hover:bg-white/5"
                            )}
                        >
                            {isAddition ? 'Include' : 'Remove'}
                        </Button>
                    </div>
                </div>
                <div className="p-3 bg-bg-darker/20">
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
        <div className="border border-yellow-500/20 rounded-md bg-yellow-500/5 my-6 overflow-hidden shadow-lg">
            <div className="bg-yellow-500/10 px-3 py-2.5 flex flex-col gap-2.5 border-b border-yellow-500/10">
                <div className="flex items-center justify-between">
                    <span className="text-yellow-400 font-bold uppercase text-[10px] tracking-widest">
                        {block.isJsonBlock ? `Property Conflict: ${block.key}` : 'Merge Conflict'}
                    </span>
                </div>
                <div className="flex flex-col gap-2 bg-bg-darker/40 p-2 rounded-lg border border-white/5">
                    <div className="flex items-center gap-2">
                        <div className="flex flex-col gap-1.5 flex-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onChoice(block.id, 'current')}
                                className={cn(
                                    "h-8 px-3 rounded-md text-[11px] font-bold transition-all flex items-center justify-start gap-2 w-full",
                                    block.choice === 'current'
                                        ? "bg-red-500/20 text-red-200 border border-red-500/30 shadow-[0_0_10px_rgba(239,68,68,0.1)]"
                                        : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
                                )}
                            >
                                <div className={cn("w-1.5 h-1.5 rounded-full", block.choice === 'current' ? "bg-red-400" : "bg-white/20")} />
                                Keep Current
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onChoice(block.id, 'both-current-first')}
                                className={cn(
                                    "h-8 px-3 rounded-md text-[11px] font-bold transition-all flex items-center justify-start gap-2 w-full",
                                    block.choice === 'both-current-first'
                                        ? "bg-blue-500/20 text-blue-200 border border-blue-500/30 shadow-[0_0_10px_rgba(59,130,246,0.1)]"
                                        : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
                                )}
                            >
                                <div className={cn("w-1.5 h-1.5 rounded-full", block.choice === 'both-current-first' ? "bg-blue-400" : "bg-white/10")} />
                                Keep Both (Current First)
                            </Button>
                        </div>

                        <div className="w-px bg-white/5 self-stretch mx-1" />

                        <div className="flex flex-col gap-1.5 flex-1">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onChoice(block.id, 'incoming')}
                                className={cn(
                                    "h-8 px-3 rounded-md text-[11px] font-bold transition-all flex items-center justify-start gap-2 w-full",
                                    block.choice === 'incoming'
                                        ? "bg-green-500/20 text-green-200 border border-green-500/30 shadow-[0_0_10px_rgba(34,197,94,0.1)]"
                                        : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
                                )}
                            >
                                <div className={cn("w-1.5 h-1.5 rounded-full", block.choice === 'incoming' ? "bg-green-400" : "bg-white/20")} />
                                Accept Incoming
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => onChoice(block.id, 'both-incoming-first')}
                                className={cn(
                                    "h-8 px-3 rounded-md text-[11px] font-bold transition-all flex items-center justify-start gap-2 w-full",
                                    block.choice === 'both-incoming-first'
                                        ? "bg-blue-500/20 text-blue-200 border border-blue-500/30 shadow-[0_0_10px_rgba(59,130,246,0.1)]"
                                        : "text-text-primary/70 hover:text-text-primary/90 hover:bg-white/5"
                                )}
                            >
                                <div className={cn("w-1.5 h-1.5 rounded-full", block.choice === 'both-incoming-first' ? "bg-blue-400" : "bg-white/10")} />
                                Keep Both (Incoming First)
                            </Button>
                        </div>
                    </div>

                    {block.subConflicts && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onChoice(block.id, 'manual')}
                            className={cn(
                                "h-8 px-3 rounded-md text-[11px] font-bold transition-all flex items-center justify-center gap-2 w-full border",
                                block.choice === 'manual'
                                    ? "bg-purple-500/20 text-purple-200 border-purple-500/30 shadow-[0_0_10px_rgba(168,85,247,0.1)]"
                                    : "text-text-primary/70 border-white/5 hover:text-text-primary/90 hover:bg-white/5"
                            )}
                        >
                            <div className={cn("w-1.5 h-1.5 rounded-full", block.choice === 'manual' ? "bg-purple-400" : "bg-white/20")} />
                            Resolve Individually
                        </Button>
                    )}
                </div>
            </div>

            {block.choice === 'manual' && block.subConflicts ? (
                <div className="p-3 flex flex-col gap-2 bg-bg-darker/40">
                    <div className="text-[9px] font-bold text-text-primary/60 uppercase tracking-[0.2em] px-2 mb-1 flex items-center gap-4">
                        <div className="w-4 flex-none" /> {/* Reorder Spacer */}
                        <div className="w-32 flex-none">Variable Resolutions</div>
                        <div className="flex-1 grid grid-cols-2 gap-4 text-center">
                            <span>Current</span>
                            <span>Incoming</span>
                        </div>
                        <div className="w-[150px] flex-none text-center">Resolve</div>
                    </div>
                    {block.subConflicts.map((sc, idx) => (
                        <div
                            key={sc.key}
                            draggable
                            onDragStart={(e) => handleDragStart(e, idx)}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e) => handleDragOver(e, idx)}
                            className={cn(
                                "flex items-center gap-4 p-2 rounded-md border group transition-all cursor-default",
                                sc.type === 'equal' ? "border-white/5 opacity-50 bg-white/5" :
                                    sc.choice === 'current' ? "border-red-500/20 bg-red-500/5" :
                                        sc.choice === 'incoming' ? "border-green-500/20 bg-green-500/5" :
                                            "border-blue-500/20 bg-blue-500/5",
                                dragIndex === idx && "opacity-20 border-accent"
                            )}
                        >
                            <div className="flex flex-col gap-0.5 w-4 flex-none">
                                <button
                                    onClick={(e) => { e.stopPropagation(); onReorderSub(block.id, sc.key, 'up'); }}
                                    disabled={idx === 0}
                                    className="text-text-primary/40 hover:text-text-primary/80 disabled:opacity-0 transition-colors"
                                >
                                    <ChevronUp size={14} />
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); onReorderSub(block.id, sc.key, 'down'); }}
                                    disabled={idx === block.subConflicts!.length - 1}
                                    className="text-text-primary/40 hover:text-text-primary/80 disabled:opacity-0 transition-colors"
                                >
                                    <ChevronDown size={14} />
                                </button>
                            </div>

                            <div className="flex items-center gap-2 w-32 flex-none">
                                <div className="p-1 text-text-primary/40 group-hover:text-text-primary/70 cursor-grab active:cursor-grabbing">
                                    <GripVertical size={14} />
                                </div>
                                <span className="text-text-primary/90 font-bold text-xs truncate flex-1">{sc.key}</span>
                            </div>

                            <div className="flex-1 grid grid-cols-2 gap-4">
                                <div className={cn(
                                    "text-[10px] font-mono p-1.5 rounded bg-bg-darker/60 border border-white/5 truncate h-7 flex items-center",
                                    (sc.choice === 'current' || sc.choice === 'both') ? "text-red-300/80 border-red-500/20" : "text-text-primary/60"
                                )}>
                                    {sc.current !== undefined ? JSON.stringify(sc.current) : <span className="italic opacity-30">&lt;empty&gt;</span>}
                                </div>
                                <div className={cn(
                                    "text-[10px] font-mono p-1.5 rounded bg-bg-darker/60 border border-white/5 truncate h-7 flex items-center",
                                    (sc.choice === 'incoming' || sc.choice === 'both') ? "text-green-300/80 border-green-500/20" : "text-text-primary/60"
                                )}>
                                    {sc.incoming !== undefined ? JSON.stringify(sc.incoming) : <span className="italic opacity-30">&lt;empty&gt;</span>}
                                </div>
                            </div>

                            <div className="w-[150px] flex-none flex gap-1 bg-bg-darker/40 p-1 rounded-md border border-white/5">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onSubChoice(block.id, sc.key, 'current')}
                                    className={cn(
                                        "flex-1 h-6 px-1 text-[10px] font-bold rounded-sm",
                                        sc.choice === 'current' ? "bg-red-500/30 text-red-100" : "text-text-primary/60 hover:bg-white/5"
                                    )}
                                >
                                    CUR
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onSubChoice(block.id, sc.key, 'incoming')}
                                    className={cn(
                                        "flex-1 h-6 px-1 text-[10px] font-bold rounded-sm",
                                        sc.choice === 'incoming' ? "bg-green-500/30 text-green-100" : "text-text-primary/60 hover:bg-white/5"
                                    )}
                                >
                                    INC
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onSubChoice(block.id, sc.key, 'both')}
                                    className={cn(
                                        "flex-1 h-6 px-1 text-[10px] font-bold rounded-sm",
                                        sc.choice === 'both' ? "bg-blue-500/30 text-blue-100" : "text-text-primary/60 hover:bg-white/5"
                                    )}
                                >
                                    BOTH
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="p-4 bg-bg-darker/40 font-mono text-[11px] leading-relaxed">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 min-w-0">
                            <div className="text-[9px] font-bold text-text-primary/60 uppercase tracking-widest mb-2">Current Version</div>
                            <pre className={cn(
                                "p-3 rounded-lg border transition-all whitespace-pre-wrap break-words",
                                isCurrentHighlighted ? "bg-red-500/5 border-red-500/20 text-red-200/80" : "bg-white/5 border-white/5 text-text-primary/60"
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