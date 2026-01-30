import { Plus, Package, CheckCircle2, Trash2, ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '../ui/button'
import { useAppStore } from '../../store/useAppStore'
import { renderMinecraftText } from '../../utils/minecraftColors'
import { cn } from '../../lib/utils'
import { Progress } from '../ui/progress'
import { useEffect } from 'react'

export const SourceQueueSection = () => {
  const sourceQueue = useAppStore((state) => state.sourceQueue)
  const targetPack = useAppStore((state) => state.targetPack)
  const addToQueue = useAppStore((state) => state.addToQueue)
  const removeFromQueue = useAppStore((state) => state.removeFromQueue)
  const updateSourceStatus = useAppStore((state) => state.updateSourceStatus)
  const setActiveModal = useAppStore((state) => state.setActiveModal)
  const setUnzipProgress = useAppStore((state) => state.setUnzipProgress)
  const setUnzippedPath = useAppStore((state) => state.setUnzippedPath)

  useEffect(() => {
    const cleanup = window.api.onZipProgress((progress) => {
      setUnzipProgress(progress.path, progress)
    })
    return cleanup
  }, [setUnzipProgress])

  const unzipPack = async (path: string) => {
    if (!path.toLowerCase().endsWith('.zip')) return

    try {
      updateSourceStatus(path, 'unzipping')
      const tempDir = await window.api.getTempDir()
      const extractPath = `${tempDir}/rpm_src_${Date.now()}_${Math.random().toString(36).substring(7)}`

      const result = await window.api.extractZip(path, extractPath)

      if (result.success) {
        setUnzippedPath(path, extractPath)
        updateSourceStatus(path, 'pending')
      } else {
        updateSourceStatus(path, 'error', result.errors.join(', '))
      }
    } catch (err) {
      updateSourceStatus(path, 'error', String(err))
    } finally {
      setUnzipProgress(path, null)
    }
  }

  const handleAddSource = async () => {
    const result = await window.api.selectFile(['zip'], true)
    if (result) {
      const paths = Array.isArray(result) ? result : [result]
      for (const path of paths) {
        const icon = await window.api.getPackIcon(path)
        addToQueue(path, icon)
        if (path.toLowerCase().endsWith('.zip')) {
          unzipPack(path)
        }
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
    const source = sourceQueue.find(s => s.path === path)
    if (source?.status === 'unzipping') return

    updateSourceStatus(path, 'analyzing')
    setActiveModal('import', path)
  }

  const isTargetUnzipping = !!useAppStore.getState().targetPackUnzipProgress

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
            disabled={isTargetUnzipping}
            className="gap-2 bg-white/5 border-white/10 hover:bg-white hover:border-white text-text-primary hover:text-black font-bold rounded-xl h-10 px-4 transition-all"
          >
            <Plus size={16} />
            Add Folder
          </Button>
          <Button
            onClick={handleAddSource}
            size="sm"
            variant="outline"
            disabled={isTargetUnzipping}
            className="gap-2 bg-white/5 border-white/10 hover:bg-white hover:border-white text-text-primary hover:text-black font-bold rounded-xl h-10 px-4 transition-all"
          >
            <Plus size={16} />
            Add Pack
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
        {sourceQueue.map((source) => (
          <div
            key={source.path}
            className={cn(
              "group relative flex items-center gap-4 p-4 rounded-xl border transition-all duration-300",
              source.status === 'completed'
                ? "bg-green-500/5 border-green-500/20"
                : "bg-white/[0.02] border-white/5 hover:border-white/10 hover:bg-white/[0.04]"
            )}
          >
            {/* Pack Icon */}
            <div className="relative flex-shrink-0">
              {source.icon ? (
                <img src={`data:image/png;base64,${source.icon}`} alt="" className="w-12 h-12 rounded-lg shadow-lg object-cover" />
              ) : (
                <div className="w-12 h-12 rounded-lg bg-white/5 flex items-center justify-center text-white/20">
                  <Package size={24} />
                </div>
              )}
              {source.status === 'completed' && (
                <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-0.5 shadow-lg border-2 border-[#111]">
                  <CheckCircle2 size={12} className="text-white" />
                </div>
              )}
            </div>

            {/* Pack Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-text-primary truncate block leading-tight">
                  {renderMinecraftText(source.path.split(/[\\/]/).pop() || '')}
                </span>
                {source.status === 'unzipping' && (
                  <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-400 bg-blue-400/10 px-2 py-0.5 rounded-full">
                    <Loader2 size={10} className="animate-spin" />
                    Unzipping
                  </span>
                )}
              </div>
              <p className="text-xs text-text-primary/30 truncate mt-1 font-mono">
                {source.path.split(/[\\/]/).pop()}
              </p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 transition-opacity">
              {source.status !== 'completed' && (
                <Button
                  onClick={() => handleAnalyze(source.path)}
                  size="sm"
                  disabled={isTargetUnzipping || source.status === 'unzipping'}
                  className={cn(
                    "font-bold rounded-lg h-9 px-4 gap-2 transition-all",
                    (isTargetUnzipping || source.status === 'unzipping')
                      ? "bg-white/5 text-white/10 border-white/5 cursor-not-allowed shadow-none"
                      : "bg-white hover:bg-white text-black shadow-lg hover:scale-105 active:scale-95"
                  )}
                >
                  Analyze
                  <ArrowRight size={16} />
                </Button>
              )}
              <Button
                onClick={() => removeFromQueue(source.path)}
                size="sm"
                variant="ghost"
                disabled={source.status === 'unzipping'}
                className={cn(
                  "w-9 h-9 p-0 rounded-lg transition-colors",
                  source.status === 'unzipping'
                    ? "text-white/5 cursor-not-allowed"
                    : "text-text-primary/20 hover:text-red-500 hover:bg-red-500/10"
                )}
              >
                <Trash2 size={18} />
              </Button>
            </div>
          </div>
        ))}

        {sourceQueue.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/5 flex items-center justify-center text-white/10 mb-4">
              <Plus size={32} />
            </div>
            <h3 className="text-lg font-bold text-text-primary/40">No packs added yet</h3>
            <p className="text-sm text-text-primary/20 max-w-[200px] mt-2">Add resource packs to begin merging</p>
          </div>
        )}
      </div>
    </section>
  )
}
