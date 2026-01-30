import { TitleBar } from '@/components/TitleBar'
import { ImportDialog } from '@/components/modals/ImportDialog'
import { LoadingOverlay } from '@/components/LoadingOverlay'
import { TargetPackSection } from '@/components/layout/TargetPackSection'
import { SourceQueueSection } from '@/components/layout/SourceQueueSection'
import { GlobalActions } from '@/components/layout/GlobalActions'
import { useAppLogic } from '@/hooks/useAppLogic'

function App() {
  const { handleDrop, handleDragOver } = useAppLogic()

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
