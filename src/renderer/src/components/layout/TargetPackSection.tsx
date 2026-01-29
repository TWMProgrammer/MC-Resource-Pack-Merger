import { Package } from 'lucide-react'
import { Button } from '../ui/button'
import { useAppStore } from '../../store/useAppStore'

export const TargetPackSection = () => {
  const targetPack = useAppStore((state) => state.targetPack)
  const targetPackIcon = useAppStore((state) => state.targetPackIcon)
  const setTargetPack = useAppStore((state) => state.setTargetPack)

  const handleSelectTarget = async () => {
    const result = await window.api.selectFolder()
    if (result) {
      const icon = await window.api.getPackIcon(result)
      setTargetPack(result, icon)
    }
  }

  const handleSelectTargetZip = async () => {
    const result = await window.api.selectFile(['zip'])
    if (result && typeof result === 'string') {
      const icon = await window.api.getPackIcon(result)
      setTargetPack(result, icon)
    }
  }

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
            <h2 className="text-xl font-bold text-text-primary tracking-tight">Target Resource Pack</h2>
            <p className="text-xs text-text-primary/40 mt-1">This is the pack that will receive the merged content.</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1 bg-black/40 p-4 rounded-xl border border-white/5 text-sm truncate font-medium text-text-primary/70 backdrop-blur-sm">
            {targetPack || <span className="text-text-primary/20 italic">No target pack selected</span>}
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
