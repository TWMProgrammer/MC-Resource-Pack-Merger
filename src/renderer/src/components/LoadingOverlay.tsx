import { useAppStore } from '../store/useAppStore'
import { AlertTriangle } from 'lucide-react'

export const LoadingOverlay = () => {
  const zipProgress = useAppStore((state) => state.zipProgress)
  const error = useAppStore((state) => state.error)
  const setError = useAppStore((state) => state.setError)

  if (!zipProgress && !error) return null

  return (
    <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center backdrop-blur-sm">
      <div className="bg-[#1e1e1e] border border-[#3e3e42] rounded-lg shadow-2xl p-8 max-w-md w-full mx-4">
        {error ? (
          <div className="flex flex-col items-center text-center">
            <AlertTriangle size={48} className="text-red-500 mb-4" />
            <h2 className="text-xl font-bold text-gray-100 mb-2">Operation Failed</h2>
            <p className="text-sm text-gray-500 mb-6">{error}</p>
            <button
              onClick={() => setError(null)}
              className="px-6 py-2 bg-accent hover:bg-blue-600 text-black rounded font-medium transition-colors"
            >
              Dismiss
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mb-6" />
            <h2 className="text-lg font-medium text-gray-200 mb-2">Opening Package...</h2>
            
            <div className="w-full bg-gray-700 h-2 rounded-full overflow-hidden mb-3">
              <div
                className="bg-accent h-full transition-all duration-200 ease-out"
                style={{ width: `${zipProgress!.total > 0 ? (zipProgress!.current / zipProgress!.total) * 100 : 0}%` }}
              />
            </div>
            
            <div className="flex justify-between w-full text-xs text-gray-500 mb-4">
              <span>{zipProgress!.total > 0 ? `${zipProgress!.current} / ${zipProgress!.total} files` : 'Initializing...'}</span>
              <span>{zipProgress!.total > 0 ? Math.round((zipProgress!.current / zipProgress!.total) * 100) : 0}%</span>
            </div>
            
            <div className="text-xs text-gray-500 truncate w-full text-center italic">
              {zipProgress!.file}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
