import { useEffect } from 'react'
import { TitleBar } from './components/TitleBar'
import { ImportDialog } from './components/modals/ImportDialog'
import { LoadingOverlay } from './components/LoadingOverlay'
import { useAppStore } from './store/useAppStore'
import { Package, Plus, ArrowRight, Trash2, CheckCircle2, Zap } from 'lucide-react'
import { Button } from './components/ui/button'
import { Badge } from './components/ui/badge'
import { Progress } from './components/ui/progress'
import { renderMinecraftText } from './utils/minecraftColors'
import { cn } from './lib/utils'

function App() {
  const targetPack = useAppStore((state) => state.targetPack)
  const targetPackIcon = useAppStore((state) => state.targetPackIcon)
  const setTargetPack = useAppStore((state) => state.setTargetPack)
  const sourceQueue = useAppStore((state) => state.sourceQueue)
  const addToQueue = useAppStore((state) => state.addToQueue)
  const removeFromQueue = useAppStore((state) => state.removeFromQueue)
  const setActiveModal = useAppStore((state) => state.setActiveModal)
  const isLoading = useAppStore((state) => state.isLoading)

  const clearQueue = useAppStore((state) => state.clearQueue)
  const updateSourceStatus = useAppStore((state) => state.updateSourceStatus)

  // Load target pack icon on mount if targetPack exists
  useEffect(() => {
    if (targetPack && !targetPackIcon) {
      window.api.getPackIcon(targetPack).then(icon => {
        if (icon) setTargetPack(targetPack, icon)
      })
    }
  }, [])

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

  const handleMergeAll = async () => {
    // Open the first pending or analyzing pack
    const nextPack = sourceQueue.find(s => s.status === 'pending' || s.status === 'analyzing')
    if (nextPack) {
      handleAnalyze(nextPack.path)
    }
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)
    for (const file of files) {
      if (file.name.toLowerCase().endsWith('.zip')) {
        // In Electron, file.path is the actual path on disk
        const path = (file as any).path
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
          {/* Target Pack Section */}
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
                    className="bg-white hover:bg-white/90 text-black border-none font-bold rounded-xl h-12 px-6 transition-all active:scale-95"
                  >
                    Select Folder
                  </Button>
                  <Button
                    onClick={handleSelectTargetZip}
                    variant="outline"
                    className="bg-white hover:bg-white/90 text-black border-none font-bold rounded-xl h-12 px-6 transition-all active:scale-95"
                  >
                    Select ZIP
                  </Button>
                </div>
              </div>
            </div>
          </section>

          {/* Source Packs Section */}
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
                  onClick={handleAddSource}
                  size="sm"
                  variant="outline"
                  className="gap-2 bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 text-text-primary font-bold rounded-xl h-10 px-4 transition-all"
                >
                  <Plus className="w-4 h-4" /> Add ZIPs
                </Button>
                <Button
                  onClick={handleAddSourceFolder}
                  size="sm"
                  variant="outline"
                  className="gap-2 bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 text-text-primary font-bold rounded-xl h-10 px-4 transition-all"
                >
                  <Plus className="w-4 h-4" /> Add Folder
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
                              : "bg-white hover:bg-white/90 text-black border-none active:scale-95 shadow-lg shadow-white/5"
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

          {/* Actions Section */}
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
                className="px-10 bg-accent hover:bg-accent/90 text-black font-extrabold rounded-xl h-14 transition-all active:scale-95 shadow-xl shadow-accent/10 flex items-center gap-3"
                disabled={!targetPack || sourceQueue.length === 0 || sourceQueue.every(s => s.status === 'completed')}
                onClick={handleMergeAll}
              >
                <Zap size={20} className="fill-current" />
                MERGE ALL PACKS
              </Button>
            </div>
          </div>
        </div>
      </main>

      <ImportDialog />
      <LoadingOverlay />
    </div>
  )
}

export default App
