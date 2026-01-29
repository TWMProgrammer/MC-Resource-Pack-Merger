import { useAppStore } from '../store/useAppStore'
import { AlertTriangle } from 'lucide-react'
import { Button } from './ui/button'

export const LoadingOverlay = () => {
  const zipProgress = useAppStore((state) => state.zipProgress)
  const error = useAppStore((state) => state.error)
  const setError = useAppStore((state) => state.setError)

  if (!zipProgress && !error) return null

  return (
    <div className="fixed inset-0 z-[9999] bg-black/90 flex items-center justify-center backdrop-blur-md">
      <div className="bg-[#0a0a0a] border border-white/5 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] p-10 max-w-md w-full mx-4 overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-accent to-transparent opacity-20" />
        
        {error ? (
          <div className="flex flex-col items-center text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 mb-6 border border-red-500/10">
              <AlertTriangle size={32} />
            </div>
            <h2 className="text-xl font-bold text-text-primary mb-2 tracking-tight">Operation Failed</h2>
            <p className="text-sm text-text-primary/40 mb-8 leading-relaxed">{error}</p>
            <Button
              onClick={() => setError(null)}
              className="w-full h-12 bg-white hover:bg-white/90 text-black font-extrabold rounded-xl transition-all active:scale-95"
            >
              DISMISS
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="relative mb-8">
              <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center text-accent border border-accent/10">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-accent border-t-transparent" />
              </div>
            </div>
            
            <h2 className="text-xl font-bold text-text-primary mb-2 tracking-tight">Opening Package...</h2>
            <p className="text-xs text-text-primary/30 mb-8 uppercase font-bold tracking-widest">Processing files</p>
            
            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden mb-4 border border-white/5">
              <div
                className="bg-accent h-full transition-all duration-300 ease-out shadow-[0_0_10px_rgba(var(--accent),0.5)]"
                style={{ width: `${zipProgress!.total > 0 ? (zipProgress!.current / zipProgress!.total) * 100 : 0}%` }}
              />
            </div>
            
            <div className="flex justify-between w-full text-[10px] text-text-primary/40 mb-6 font-mono font-bold">
              <span>{zipProgress!.total > 0 ? `${zipProgress!.current.toLocaleString()} / ${zipProgress!.total.toLocaleString()} FILES` : 'INITIALIZING...'}</span>
              <span className="text-accent">{zipProgress!.total > 0 ? Math.round((zipProgress!.current / zipProgress!.total) * 100) : 0}%</span>
            </div>
            
            <div className="text-[11px] text-text-primary/20 truncate w-full text-center font-medium italic bg-white/5 py-2 px-4 rounded-lg border border-white/5">
              {zipProgress!.file}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
