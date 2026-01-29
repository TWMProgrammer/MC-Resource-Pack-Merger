import { ChevronUp, ChevronDown, GripVertical } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '../../../ui/button'
import { SubConflict } from '../types'

interface ConflictRowProps {
    blockId: number
    sc: SubConflict
    idx: number
    dragIndex: number | null
    totalCount: number
    onSubChoice: (blockId: number, subKey: string, choice: SubConflict['choice']) => void
    onReorderSub: (blockId: number, subKey: string, direction: 'up' | 'down') => void
    onDragStart: (e: React.DragEvent, index: number) => void
    onDragEnd: (e: React.DragEvent) => void
    onDragOver: (e: React.DragEvent, index: number) => void
}

export const ConflictRow = ({
    blockId,
    sc,
    idx,
    dragIndex,
    totalCount,
    onSubChoice,
    onReorderSub,
    onDragStart,
    onDragEnd,
    onDragOver
}: ConflictRowProps) => {
    return (
        <div
            draggable
            onDragStart={(e) => onDragStart(e, idx)}
            onDragEnd={onDragEnd}
            onDragOver={(e) => onDragOver(e, idx)}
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
                    onClick={(e) => { e.stopPropagation(); onReorderSub(blockId, sc.key, 'up'); }}
                    disabled={idx === 0}
                    className="text-text-primary/20 hover:text-text-primary/80 disabled:opacity-0 transition-colors p-0.5"
                >
                    <ChevronUp size={16} />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onReorderSub(blockId, sc.key, 'down'); }}
                    disabled={idx === totalCount - 1}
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
                    onClick={() => onSubChoice(blockId, sc.key, 'current')}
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
                    onClick={() => onSubChoice(blockId, sc.key, 'incoming')}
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
                    onClick={() => onSubChoice(blockId, sc.key, 'both')}
                    className={cn(
                        "flex-1 h-7 px-1 text-[10px] font-black rounded-lg transition-all active:scale-95",
                        sc.choice === 'both' ? "bg-blue-500/40 text-blue-100 shadow-lg shadow-blue-500/10" : "text-text-primary/40 hover:text-text-primary/80 hover:bg-white/5"
                    )}
                >
                    BOTH
                </Button>
            </div>
        </div>
    )
}
