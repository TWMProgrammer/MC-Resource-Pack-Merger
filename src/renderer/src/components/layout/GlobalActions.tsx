import { Zap } from 'lucide-react'
import { Button } from '../ui/button'
import { useAppStore } from '../../store/useAppStore'
import { cn } from '../../lib/utils'

export const GlobalActions = () => {
  const targetPack = useAppStore((state) => state.targetPack)
  const sourceQueue = useAppStore((state) => state.sourceQueue)
  const clearQueue = useAppStore((state) => state.clearQueue)
  const updateSourceStatus = useAppStore((state) => state.updateSourceStatus)
  const setActiveModal = useAppStore((state) => state.setActiveModal)

  const handleAnalyze = (path: string) => {
    updateSourceStatus(path, 'analyzing')
    setActiveModal('import', path)
  }

  const handleMergeAll = async () => {
    const nextPack = sourceQueue.find(s => s.status === 'pending' || s.status === 'analyzing')
    if (nextPack) {
      handleAnalyze(nextPack.path)
    }
  }

  return (
    <div className="flex justify-between items-center bg-[#111] p-6 rounded-2xl border border-white/5 shadow-2xl flex-shrink-0">
      <Button
        variant="ghost"
        onClick={clearQueue}
        disabled={sourceQueue.length === 0}
        className="text-text-primary/40 hover:text-text-primary hover:bg-white/5 font-bold rounded-xl transition-all"
      >
        Clear All
      </Button>

      <div className="flex items-center gap-4">
        <div className="text-right mr-2">
          <p className="text-[10px] text-text-primary/30 uppercase font-bold tracking-widest">Total Packs</p>
          <p className="text-lg font-bold text-text-primary">{sourceQueue.length}</p>
        </div>
        <Button
          size="lg"
          className={cn(
            "px-10 font-extrabold rounded-xl h-14 transition-all active:scale-95 shadow-xl flex items-center gap-3",
            (!targetPack || sourceQueue.length === 0 || sourceQueue.every(s => s.status === 'completed'))
              ? "bg-white/10 text-text-primary/20 cursor-not-allowed shadow-none"
              : "bg-accent hover:bg-green-600 hover:text-white text-black shadow-accent/10"
          )}
          disabled={!targetPack || sourceQueue.length === 0 || sourceQueue.every(s => s.status === 'completed')}
          onClick={handleMergeAll}
        >
          <Zap size={20} className="fill-current" />
          MERGE ALL PACKS
        </Button>
      </div>
    </div>
  )
}
