import { Search, AlertTriangle } from 'lucide-react'
import { motion } from 'framer-motion'
import { Progress } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'

interface ImportProcessingProps {
  analyzing: boolean
  error: string | null
  zipProgress: any
  scanProgress: any
  onClose: () => void
}

export const ImportProcessing = ({ analyzing, error, zipProgress, scanProgress, onClose }: ImportProcessingProps) => {
  if (!analyzing && !error) return null

  return (
    <div className="flex-1 flex flex-col min-w-0 bg-[#0a0a0a]">
      {analyzing ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 space-y-8">
          <div className="relative">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
              className="w-32 h-32 rounded-full border-4 border-accent/10 border-t-accent shadow-[0_0_40px_rgba(var(--accent-rgb),0.2)]"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <Search className="text-accent animate-pulse" size={32} />
            </div>
          </div>

          <div className="text-center space-y-4 max-w-sm">
            <h3 className="text-xl font-black tracking-tight text-white">Processing Pack</h3>
            <p className="text-sm text-text-primary/40 font-medium">
              {zipProgress ? `Extracting: ${zipProgress.file}` :
                scanProgress ? `Scanning: ${scanProgress.file}` :
                  'Preparing files for comparison...'}
            </p>

            <div className="space-y-2">
              <Progress
                value={zipProgress ? (zipProgress.current / zipProgress.total) * 100 :
                  scanProgress ? (scanProgress.current / scanProgress.total) * 100 : 0}
                className="h-2 bg-white/5 overflow-hidden rounded-full border border-white/5"
              />
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-text-primary/30">
                <span>{zipProgress ? 'Extracting' : 'Scanning'}</span>
                <span>
                  {zipProgress ? `${zipProgress.current} / ${zipProgress.total}` :
                    scanProgress ? `${scanProgress.current} / ${scanProgress.total}` : '0%'}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : error ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
          <div className="w-20 h-20 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500 mb-6 border border-red-500/20 shadow-lg">
            <AlertTriangle size={40} />
          </div>
          <h3 className="text-xl font-black tracking-tight text-white mb-2">Analysis Failed</h3>
          <p className="text-sm text-text-primary/40 font-medium max-w-md mb-8">{error}</p>
          <Button
            onClick={onClose}
            className="bg-white/5 hover:bg-white/10 text-white font-bold px-8 rounded-xl border border-white/10"
          >
            Close Dialog
          </Button>
        </div>
      ) : null}
    </div>
  )
}
