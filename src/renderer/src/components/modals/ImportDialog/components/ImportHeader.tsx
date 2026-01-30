import { Package, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DialogTitle } from "@/components/ui/dialog"

interface ImportHeaderProps {
  currentSource: any
  importSource: string | null
  onClose: () => void
}

export const ImportHeader = ({ currentSource, importSource, onClose }: ImportHeaderProps) => {
  return (
    <div className="relative flex-shrink-0 overflow-hidden p-6 border-b border-white/5 bg-gradient-to-r from-bg-dark to-bg-darker">
      <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
        <Package size={120} />
      </div>

      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center text-accent shadow-inner border border-accent/20 overflow-hidden">
            {currentSource?.icon ? (
              <img src={`data:image/png;base64,${currentSource.icon}`} alt="Pack Icon" className="w-full h-full object-cover" />
            ) : (
              <Package size={24} />
            )}
          </div>
          <div>
            <DialogTitle className="text-2xl font-black tracking-tighter text-white flex items-center gap-2">
              Importing Pack
              <Badge variant="outline" className="ml-2 border-accent/30 text-accent bg-accent/5">Analysis</Badge>
            </DialogTitle>
            <p className="text-xs text-text-primary/30 font-medium break-all mt-1 leading-relaxed opacity-80">
              {importSource}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={onClose}
          className="rounded-xl hover:bg-white/5 text-text-primary/40 hover:text-white transition-all active:scale-95"
        >
          <X size={20} />
        </Button>
      </div>
    </div>
  )
}
