import { AlertTriangle } from 'lucide-react'
import { FileType } from './types'

interface DiffHeaderProps {
  currentPath: string
  fileType: FileType
}

export const DiffHeader = ({ currentPath, fileType }: DiffHeaderProps) => {
  return (
    <div className="relative flex-shrink-0 overflow-hidden p-6 border-b border-white/5 bg-gradient-to-r from-bg-dark to-bg-darker">
      <div className="flex items-center justify-between relative z-10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-yellow-500/10 flex items-center justify-center text-yellow-500 shadow-inner border border-yellow-500/10">
            <AlertTriangle size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-text-primary tracking-tight">Resolve Conflict</h2>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-[11px] text-text-primary/40 font-mono bg-white/5 px-2 py-0.5 rounded border border-white/5">
                {currentPath.split(/[/\\]/).pop()}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end mr-4">
            <span className="text-[10px] text-text-primary/30 uppercase font-bold tracking-widest mb-1">File Type</span>
            <span className="text-[10px] text-text-primary/60 font-medium uppercase tracking-wider bg-white/5 px-2 py-0.5 rounded border border-white/5">
              {fileType}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
