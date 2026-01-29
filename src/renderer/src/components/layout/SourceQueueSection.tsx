import { Plus, Package, CheckCircle2, Trash2, ArrowRight } from 'lucide-react'
import { Button } from '../ui/button'
import { useAppStore } from '../../store/useAppStore'
import { renderMinecraftText } from '../../utils/minecraftColors'
import { cn } from '../../lib/utils'

export const SourceQueueSection = () => {
  const sourceQueue = useAppStore((state) => state.sourceQueue)
  const targetPack = useAppStore((state) => state.targetPack)
  const addToQueue = useAppStore((state) => state.addToQueue)
  const removeFromQueue = useAppStore((state) => state.removeFromQueue)
  const updateSourceStatus = useAppStore((state) => state.updateSourceStatus)
  const setActiveModal = useAppStore((state) => state.setActiveModal)

  const handleAddSource = async () => {
    const result = await window.api.selectFile(['zip'], true)
    if (result) {
      if (Array.isArray(result)) {
        for (const path of result) {
          const icon = await window.api.getPackIcon(path)
          addToQueue(path, icon)
        }
      } else {
        const icon = await window.api.getPackIcon(result)
        addToQueue(result, icon)
      }
    }
  }

  const handleAddSourceFolder = async () => {
    const result = await window.api.selectFolder()
    if (result) {
      const icon = await window.api.getPackIcon(result)
      addToQueue(result, icon)
    }
  }

  const handleAnalyze = (path: string) => {
    updateSourceStatus(path, 'analyzing')
    setActiveModal('import', path)
  }

  return (
    <section className="flex-1 min-h-0 bg-[#111] p-8 rounded-2xl border border-white/5 shadow-2xl relative flex flex-col overflow-hidden">
      <div className="flex justify-between items-center mb-6 flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-green-500/10 flex items-center justify-center text-green-500 shadow-inner border border-green-500/10">
            <Plus size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-text-primary tracking-tight">Source Packs</h2>
            <p className="text-xs text-text-primary/40 mt-1">Select the resource packs you want to merge into the target.</p>
          </div>
        </div>

        <div className="flex gap-3">
          <Button
            onClick={handleAddSourceFolder}
            size="sm"
            variant="outline"
            className="gap-2 bg-white/5 border-white/10 hover:bg-white hover:border-white text-text-primary hover:text-black font-bold rounded-xl h-10 px-4 transition-all"
          >
            <Plus className="w-4 h-4" /> Add Folder
          </Button>
          <Button
            onClick={handleAddSource}
            size="sm"
            variant="outline"
            className="gap-2 bg-white/5 border-white/10 hover:bg-white hover:border-white text-text-primary hover:text-black font-bold rounded-xl h-10 px-4 transition-all"
          >
            <Plus className="w-4 h-4" /> Add ZIPs
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 min-h-0">
        {sourceQueue.length === 0 ? (
          <div className="h-full border-2 border-dashed border-white/5 rounded-2xl flex flex-col items-center justify-center p-8 text-center group hover:border-white/10 transition-colors">
            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4 text-text-primary/20 group-hover:text-text-primary/40 transition-colors">
              <Plus size={32} />
            </div>
            <p className="text-text-primary/30 font-medium">Drag and drop ZIP files here or use the buttons above</p>
          </div>
        ) : (
          <div className="space-y-3">
            {sourceQueue.map((source) => (
              <div key={source.path} className="flex items-center gap-4 bg-black/40 p-4 rounded-xl border border-white/5 group hover:border-white/10 transition-all backdrop-blur-sm">
                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-text-primary/40 group-hover:text-text-primary/60 transition-colors overflow-hidden">
                  {source.icon ? (
                    <img src={`data:image/png;base64,${source.icon}`} alt="Pack Icon" className="w-full h-full object-cover" />
                  ) : (
                    <Package size={20} />
                  )}
                </div>
                <div className="flex-1 truncate text-sm">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-[15px]">{renderMinecraftText(source.path.split(/[\\/]/).pop() || '')}</span>
                    {source.status === 'completed' && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20">
                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                        <span className="text-[10px] text-green-500 font-bold uppercase tracking-wider">Merged</span>
                      </div>
                    )}
                    {source.status === 'analyzing' && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-accent/10 border border-accent/20">
                        <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                        <span className="text-[10px] text-accent font-bold uppercase tracking-wider">Analyzing</span>
                      </div>
                    )}
                    {source.status === 'merging' && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-yellow-500/10 border border-yellow-500/20">
                        <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 animate-pulse" />
                        <span className="text-[10px] text-yellow-500 font-bold uppercase tracking-wider">Merging</span>
                      </div>
                    )}
                    {source.status === 'error' && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/20">
                        <span className="text-[10px] text-red-500 font-bold uppercase tracking-wider">Error</span>
                      </div>
                    )}
                  </div>
                  <div className="text-[11px] text-text-primary/30 truncate mt-0.5 font-mono">{source.path}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeFromQueue(source.path)}
                    className="text-text-primary/20 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleAnalyze(source.path)}
                    disabled={!targetPack || source.status === 'completed'}
                    className={cn(
                      "gap-2 font-bold rounded-lg h-9 px-4 transition-all",
                      source.status === 'completed'
                        ? "bg-white/5 text-text-primary/20 border border-white/5 cursor-default"
                        : (!targetPack
                          ? "bg-white/20 text-text-primary/40 border border-white/10 cursor-not-allowed"
                          : "bg-white hover:bg-[#e2e2e2] hover:scale-[1.02] text-black border-none active:scale-95 shadow-lg shadow-white/5 hover:shadow-white/10")
                    )}
                  >
                    {source.status === 'completed' ? 'Merged' : 'Analyze'} <ArrowRight className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
