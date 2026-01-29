import { useEffect } from 'react'
import { TitleBar } from './components/TitleBar'
import { ImportDialog } from './components/modals/ImportDialog'
import { LoadingOverlay } from './components/LoadingOverlay'
import { useAppStore } from './store/useAppStore'
import { TargetPackSection } from './components/layout/TargetPackSection'
import { SourceQueueSection } from './components/layout/SourceQueueSection'
import { GlobalActions } from './components/layout/GlobalActions'

function App() {
  const targetPack = useAppStore((state) => state.targetPack)
  const setTargetPack = useAppStore((state) => state.setTargetPack)
  const addToQueue = useAppStore((state) => state.addToQueue)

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
        continue
      }

      if (isZip) {
        const icon = await window.api.getPackIcon(path)
        addToQueue(path, icon)
      } else {
        // Check if it's a folder (if it's not a zip and has no extension it's likely a folder)
        const icon = await window.api.getPackIcon(path)
        addToQueue(path, icon)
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
