import { Zap, FolderUp, Archive } from 'lucide-react'
import { Button } from '../ui/button'
import { useAppStore } from '../../store/useAppStore'
import { cn } from '../../lib/utils'
import { useState } from 'react'

export const GlobalActions = () => {
  const targetPack = useAppStore((state) => state.targetPack)
  const targetPackName = useAppStore((state) => state.targetPackName)
  const targetPackUnzippedPath = useAppStore((state) => state.targetPackUnzippedPath)
  const sourceQueue = useAppStore((state) => state.sourceQueue)
  const clearQueue = useAppStore((state) => state.clearQueue)
  const updateSourceStatus = useAppStore((state) => state.updateSourceStatus)
  const setActiveModal = useAppStore((state) => state.setActiveModal)
  const setLoading = useAppStore((state) => state.setLoading)
  const setError = useAppStore((state) => state.setError)
  const isTargetUnzipping = !!useAppStore((state) => state.targetPackUnzipProgress)

  const [isExporting, setIsExporting] = useState(false)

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

  const handleExportFolder = async () => {
    const sourcePath = targetPackUnzippedPath || (targetPack?.toLowerCase().endsWith('.zip') ? null : targetPack)
    if (!sourcePath) return

    try {
      const destination = await window.api.selectFolder()
      if (!destination) return

      setIsExporting(true)
      setLoading(true)

      const exportPath = `${destination}/${targetPackName || 'Merged Pack'}`
      await window.api.copyDir(sourcePath, exportPath)

      console.log('Exported to folder:', exportPath)
    } catch (err) {
      console.error('Export folder error:', err)
      setError('Failed to export folder: ' + (err as Error).message)
    } finally {
      setIsExporting(false)
      setLoading(false)
    }
  }

  const handleExportZip = async () => {
    const sourcePath = targetPackUnzippedPath || (targetPack?.toLowerCase().endsWith('.zip') ? null : targetPack)
    if (!sourcePath) return

    try {
      const defaultName = `${targetPackName || 'Merged Pack'}.zip`
      const destination = await window.api.saveFile(defaultName, ['zip'])
      if (!destination) return

      setIsExporting(true)
      setLoading(true)

      // If the source is already a ZIP and we don't have an unzipped version, just copy it
      if (sourcePath.toLowerCase().endsWith('.zip')) {
        await window.api.copyFile(sourcePath, destination)
      } else {
        await window.api.createZip(sourcePath, destination)
      }

      console.log('Exported to ZIP:', destination)
    } catch (err) {
      console.error('Export ZIP error:', err)
      setError('Failed to export ZIP: ' + (err as Error).message)
    } finally {
      setIsExporting(false)
      setLoading(false)
    }
  }

  const isAllCompleted = sourceQueue.length > 0 && sourceQueue.every(s => s.status === 'completed')

  return (
    <div className="flex justify-between items-center bg-[#111] p-6 rounded-2xl border border-white/5 shadow-2xl flex-shrink-0">
      <Button
        variant="ghost"
        onClick={clearQueue}
        disabled={sourceQueue.length === 0 || isExporting}
        className="text-text-primary/40 hover:text-text-primary hover:bg-white/5 font-bold rounded-xl transition-all"
      >
        Clear All
      </Button>

      <div className="flex items-center gap-4">
        <div className="text-right mr-2">
          <p className="text-[10px] text-text-primary/30 uppercase font-bold tracking-widest">Total Packs</p>
          <p className="text-lg font-bold text-text-primary">{sourceQueue.length}</p>
        </div>

        {isAllCompleted ? (
          <div className="flex gap-3">
            <Button
              size="lg"
              onClick={handleExportFolder}
              disabled={isExporting}
              className="px-6 font-extrabold rounded-xl h-14 transition-all active:scale-95 bg-white/5 hover:bg-white/10 text-text-primary border border-white/10 flex items-center gap-3"
            >
              <FolderUp size={20} />
              EXPORT FOLDER
            </Button>
            <Button
              size="lg"
              onClick={handleExportZip}
              disabled={isExporting}
              className="px-6 font-extrabold rounded-xl h-14 transition-all active:scale-95 bg-accent hover:bg-green-600 text-black flex items-center gap-3 shadow-lg shadow-accent/10"
            >
              <Archive size={20} />
              EXPORT ZIP
            </Button>
          </div>
        ) : (
          <Button
            size="lg"
            className={cn(
              "px-10 font-extrabold rounded-xl h-14 transition-all active:scale-95 shadow-xl flex items-center gap-3",
              (!targetPack || isTargetUnzipping || sourceQueue.length === 0 || sourceQueue.every(s => s.status === 'completed'))
                ? "bg-white/10 text-text-primary/20 cursor-not-allowed shadow-none"
                : "bg-accent hover:bg-green-600 hover:text-white text-black shadow-accent/10"
            )}
            disabled={!targetPack || isTargetUnzipping || sourceQueue.length === 0 || isExporting}
            onClick={handleMergeAll}
          >
            <Zap size={20} className="fill-current" />
            MERGE ALL PACKS
          </Button>
        )}
      </div>
    </div>
  )
}
