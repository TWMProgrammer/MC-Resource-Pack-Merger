import { TitleBar } from './components/TitleBar'
import { ImportDialog } from './components/modals/ImportDialog'
import { LoadingOverlay } from './components/LoadingOverlay'
import { useAppStore } from './store/useAppStore'
import { Package, Plus, ArrowRight, Trash2, CheckCircle2 } from 'lucide-react'
import { Button } from './components/ui/button'
import { Badge } from './components/ui/badge'
import { Progress } from './components/ui/progress'
import { renderMinecraftText } from './utils/minecraftColors'

function App() {
  const targetPack = useAppStore((state) => state.targetPack)
  const setTargetPack = useAppStore((state) => state.setTargetPack)
  const sourceQueue = useAppStore((state) => state.sourceQueue)
  const addToQueue = useAppStore((state) => state.addToQueue)
  const removeFromQueue = useAppStore((state) => state.removeFromQueue)
  const setActiveModal = useAppStore((state) => state.setActiveModal)
  const isLoading = useAppStore((state) => state.isLoading)

  const clearQueue = useAppStore((state) => state.clearQueue)
  const updateSourceStatus = useAppStore((state) => state.updateSourceStatus)

  const handleSelectTarget = async () => {
    const result = await window.api.selectFolder()
    if (result) {
      setTargetPack(result)
    }
  }

  const handleSelectTargetZip = async () => {
    const result = await window.api.selectFile(['zip'])
    if (result && typeof result === 'string') {
      setTargetPack(result)
    }
  }

  const handleAddSource = async () => {
    const result = await window.api.selectFile(['zip'], true)
    if (result) {
      if (Array.isArray(result)) {
        result.forEach(path => addToQueue(path))
      } else {
        addToQueue(result)
      }
    }
  }

  const handleAddSourceFolder = async () => {
    const result = await window.api.selectFolder()
    if (result) {
      addToQueue(result)
    }
  }

  const handleAnalyze = (path: string) => {
    updateSourceStatus(path, 'analyzing')
    setActiveModal('import', path)
  }

  const handleMergeAll = async () => {
    // Open the first pending or analyzing pack
    const nextPack = sourceQueue.find(s => s.status === 'pending' || s.status === 'analyzing')
    if (nextPack) {
      handleAnalyze(nextPack.path)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    files.forEach(file => {
      if (file.name.toLowerCase().endsWith('.zip')) {
        // In Electron, file.path is the actual path on disk
        addToQueue((file as any).path)
      }
    })
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  return (
    <div
      className="h-screen flex flex-col bg-[#1e1e1e] text-gray-300 overflow-hidden font-sans"
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      <TitleBar />

      <main className="flex-1 overflow-auto p-8 max-w-5xl mx-auto w-full">
        <div className="space-y-8">
          {/* Target Pack Section */}
          <section className="bg-[#252526] p-6 rounded-lg border border-[#333] shadow-lg">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-400" />
              Target Resource Pack
            </h2>
            <div className="flex items-center gap-4">
              <div className="flex-1 bg-[#1e1e1e] p-3 rounded border border-[#444] text-sm truncate">
                {targetPack || <span className="text-gray-500 italic">No target pack selected</span>}
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSelectTarget} variant="secondary" className="bg-white text-black hover:bg-gray-200 border-none">
                  Select Folder
                </Button>
                <Button onClick={handleSelectTargetZip} variant="secondary" className="bg-white text-black hover:bg-gray-200 border-none">
                  Select ZIP
                </Button>
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-500">
              This is the pack that will receive the merged content.
            </p>
          </section>

          {/* Source Packs Section */}
          <section className="bg-[#252526] p-6 rounded-lg border border-[#333] shadow-lg">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold flex items-center gap-2">
                <Plus className="w-5 h-5 text-green-400" />
                Source Packs to Merge
              </h2>
              <div className="flex gap-2">
                <Button onClick={handleAddSource} size="sm" variant="secondary" className="gap-1 bg-white text-black hover:bg-gray-200 border-none">
                  <Plus className="w-4 h-4" /> Add ZIPs
                </Button>
                <Button onClick={handleAddSourceFolder} size="sm" variant="secondary" className="gap-1 bg-white text-black hover:bg-gray-200 border-none">
                  <Plus className="w-4 h-4" /> Add Folder
                </Button>
              </div>
            </div>

            {sourceQueue.length === 0 ? (
              <div className="border-2 border-dashed border-[#444] rounded-lg p-12 text-center text-gray-500">
                <p>Drag and drop ZIP files here or use the "Add Packs" button</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sourceQueue.map((source) => (
                  <div key={source.path} className="flex items-center gap-4 bg-[#1e1e1e] p-3 rounded border border-[#444]">
                    <div className="flex-1 truncate text-sm">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{renderMinecraftText(source.path.split(/[\\/]/).pop() || '')}</span>
                        {source.status === 'completed' && <CheckCircle2 className="w-3 h-3 text-green-500" />}
                        {source.status === 'analyzing' && <Badge variant="outline" className="text-[10px] py-0 h-4 bg-blue-500/10 text-blue-400 border-blue-500/20">Analyzing</Badge>}
                        {source.status === 'merging' && <Badge variant="outline" className="text-[10px] py-0 h-4 bg-yellow-500/10 text-yellow-400 border-yellow-500/20">Merging</Badge>}
                        {source.status === 'error' && <Badge variant="destructive" className="text-[10px] py-0 h-4">Error</Badge>}
                      </div>
                      <div className="text-[10px] text-gray-500 truncate">{source.path}</div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFromQueue(source.path)}
                      className="text-gray-500 hover:text-red-400"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleAnalyze(source.path)}
                      disabled={!targetPack || source.status === 'completed'}
                      className="gap-1 bg-white text-black hover:bg-gray-200 border-none"
                    >
                      {source.status === 'completed' ? 'Merged' : 'Analyze'} <ArrowRight className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Actions Section */}
          <div className="flex justify-end gap-4">
            <Button variant="ghost" onClick={clearQueue} disabled={sourceQueue.length === 0}>Clear All</Button>
            <Button
              size="lg"
              className="px-8 bg-blue-600 hover:bg-blue-500 text-white font-bold"
              disabled={!targetPack || sourceQueue.length === 0 || sourceQueue.every(s => s.status === 'completed')}
              onClick={handleMergeAll}
            >
              Merge All
            </Button>
          </div>
        </div>
      </main>

      <ImportDialog />
      <LoadingOverlay />
    </div>
  )
}

export default App
