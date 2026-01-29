import { useEffect } from 'react'
import { TitleBar } from '@/components/TitleBar'
import { ImportDialog } from '@/components/modals/ImportDialog'
import { LoadingOverlay } from '@/components/LoadingOverlay'
import { useAppStore } from '@/store/useAppStore'
import { TargetPackSection } from '@/components/layout/TargetPackSection'
import { SourceQueueSection } from '@/components/layout/SourceQueueSection'
import { GlobalActions } from '@/components/layout/GlobalActions'

function App() {
  const targetPack = useAppStore((state) => state.targetPack)
  const setTargetPack = useAppStore((state) => state.setTargetPack)
  const addToQueue = useAppStore((state) => state.addToQueue)
  const updateSourceStatus = useAppStore((state) => state.updateSourceStatus)
  const setUnzipProgress = useAppStore((state) => state.setUnzipProgress)
  const setUnzippedPath = useAppStore((state) => state.setUnzippedPath)
  const setTargetPackUnzippedPath = useAppStore((state) => state.setTargetPackUnzippedPath)
  const setTargetPackUnzipProgress = useAppStore((state) => state.setTargetPackUnzipProgress)

  useEffect(() => {
    const cleanup = window.api.onZipProgress((progress) => {
      setUnzipProgress(progress.path, progress)
      if (progress.path === targetPack) {
        setTargetPackUnzipProgress(progress)
      }
    })
    return cleanup
  }, [setUnzipProgress, setTargetPackUnzipProgress, targetPack])

  const unzipTarget = async (path: string) => {
    if (!path.toLowerCase().endsWith('.zip')) {
      setTargetPackUnzippedPath(null)
      return
    }

    try {
      setTargetPackUnzippedPath(null)
      const tempDir = await window.api.getTempDir()
      const extractPath = `${tempDir}/rpm_target_${Date.now()}_${Math.random().toString(36).substring(7)}`

      const result = await window.api.extractZip(path, extractPath)

      if (result.success) {
        setTargetPackUnzippedPath(extractPath)
      }
    } catch (err) {
      console.error('Error unzipping target pack:', err)
    } finally {
      setTargetPackUnzipProgress(null)
    }
  }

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

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)

    for (const file of files) {
      const path = (file as any).path
      const isZip = file.name.toLowerCase().endsWith('.zip')

      // If no target pack is selected, the first folder/zip becomes the target
      if (!targetPack) {
        const icon = await window.api.getPackIcon(path)
        setTargetPack(path, icon)
        if (isZip) {
          unzipTarget(path)
        }
        continue
      }

      const icon = await window.api.getPackIcon(path)
      addToQueue(path, icon)

      if (isZip) {
        unzipPack(path)
      }
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  return (
    <div
      className="h-screen flex flex-col bg-[#0a0a0a] text-text-primary overflow-hidden font-sans"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <TitleBar />

      <main className="flex-1 flex flex-col p-8 max-w-5xl mx-auto w-full min-h-0 overflow-hidden">
        <div className="flex flex-col h-full gap-6">
          <TargetPackSection />
          <SourceQueueSection />
          <GlobalActions />
        </div>
      </main>

      <ImportDialog />
      <LoadingOverlay />
    </div>
  )
}

export default App
