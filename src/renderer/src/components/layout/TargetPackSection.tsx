import { Package, Loader2 } from 'lucide-react'
import { Button } from '../ui/button'
import { useAppStore } from '../../store/useAppStore'
import { Progress } from '../ui/progress'
import { useAppLogic } from '@/hooks/useAppLogic'
import { renderMinecraftText } from '@/utils/minecraftColors'

export const TargetPackSection = () => {
  const targetPack = useAppStore((state) => state.targetPack)
  const targetPackName = useAppStore((state) => state.targetPackName)
  const targetPackDescription = useAppStore((state) => state.targetPackDescription)
  const targetPackIcon = useAppStore((state) => state.targetPackIcon)
  const targetPackUnzippedPath = useAppStore((state) => state.targetPackUnzippedPath)
  const targetPackUnzipProgress = useAppStore((state) => state.targetPackUnzipProgress)

  const { handleSelectTarget, handleSelectTargetZip } = useAppLogic()

  return (
    <section className="bg-[#111] p-8 rounded-2xl border border-white/5 shadow-2xl relative overflow-hidden group flex-shrink-0">
      <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none transition-opacity group-hover:opacity-[0.05]">
        <Package size={120} />
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center text-accent shadow-inner border border-accent/20 overflow-hidden">
            {targetPackIcon ? (
              <img src={`data:image/png;base64,${targetPackIcon}`} alt="Pack Icon" className="w-full h-full object-cover" />
            ) : (
              <Package size={24} />
            )}
          </div>
          <div>
            <h2 className="text-xl font-bold text-text-primary tracking-tight">
              {targetPackName ? renderMinecraftText(targetPackName) : 'Target Resource Pack'}
            </h2>
            <p className="text-xs text-text-primary/40 mt-1">
              {targetPackDescription ? renderMinecraftText(targetPackDescription) : 'This is the pack that will receive the merged content.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1 bg-black/40 p-4 rounded-xl border border-white/5 text-sm truncate font-medium text-text-primary/70 backdrop-blur-sm relative min-h-[52px] flex items-center">
            {targetPack ? (
              <div className="flex flex-col w-full min-w-0">
                <span className="truncate text-xs text-text-primary/40 mb-1">{targetPack}</span>
                {targetPack.toLowerCase().endsWith('.zip') && !targetPackUnzippedPath && targetPackUnzipProgress && (
                  <div className="mt-2 w-full">
                    <div className="flex justify-between text-[9px] text-accent mb-1 font-bold uppercase tracking-tighter">
                      <span className="truncate max-w-[200px]">{targetPackUnzipProgress.file}</span>
                      <span>{Math.round((targetPackUnzipProgress.current / (targetPackUnzipProgress.total || 1)) * 100)}%</span>
                    </div>
                    <Progress
                      value={(targetPackUnzipProgress.current / (targetPackUnzipProgress.total || 1)) * 100}
                      className="h-1 bg-accent/10"
                      indicatorClassName="bg-accent shadow-[0_0_8px_rgba(var(--accent-rgb),0.5)]"
                    />
                  </div>
                )}
                {targetPack.toLowerCase().endsWith('.zip') && !targetPackUnzippedPath && !targetPackUnzipProgress && (
                  <div className="flex items-center gap-2 mt-1 text-[10px] text-accent font-bold uppercase tracking-wider">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    Initializing...
                  </div>
                )}
              </div>
            ) : (
              <span className="text-text-primary/20 italic">No target pack selected</span>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleSelectTarget}
              variant="outline"
              className="bg-white hover:bg-[#e2e2e2] hover:scale-[1.02] text-black border-none font-bold rounded-xl h-12 px-6 transition-all active:scale-95 shadow-lg hover:shadow-white/10"
            >
              Select Folder
            </Button>
            <Button
              onClick={handleSelectTargetZip}
              variant="outline"
              className="bg-white hover:bg-[#e2e2e2] hover:scale-[1.02] text-black border-none font-bold rounded-xl h-12 px-6 transition-all active:scale-95 shadow-lg hover:shadow-white/10"
            >
              Select ZIP
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
