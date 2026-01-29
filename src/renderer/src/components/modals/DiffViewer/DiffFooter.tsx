import { Save } from 'lucide-react'
import { Button } from '../../ui/button'
import { FileType } from './types'

interface DiffFooterProps {
  fileType: FileType
  onClose: () => void
  onResolve: (action: 'overwrite' | 'skip' | 'merged') => void
  onSave: () => void
}

export const DiffFooter = ({ fileType, onClose, onResolve, onSave }: DiffFooterProps) => {
  return (
    <div className="h-20 border-t border-white/5 bg-bg-darker flex items-center justify-between px-8">
      <Button
        variant="ghost"
        onClick={onClose}
        className="text-text-primary/40 hover:text-text-primary hover:bg-white/5 font-bold rounded-xl h-11 px-6 transition-all"
      >
        Go Back
      </Button>

      <div className="flex items-center gap-6">
        <div className="text-right hidden md:block">
          <p className="text-[10px] text-text-primary/30 uppercase font-bold tracking-widest">Conflict Resolution</p>
          <p className="text-[11px] text-text-primary/50 italic">
            {fileType === 'text' ? 'Review blocks and choose versions' : 'Choose which file to keep'}
          </p>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => onResolve('skip')}
            className="h-11 px-6 rounded-xl bg-white/5 border-white/10 hover:bg-white hover:text-black hover:border-white text-text-primary font-bold transition-all"
          >
            Keep Current
          </Button>
          <Button
            variant="outline"
            onClick={() => onResolve('overwrite')}
            className="h-11 px-6 rounded-xl bg-white/5 border-white/10 hover:bg-white hover:text-black hover:border-white text-text-primary font-bold transition-all"
          >
            Use Incoming
          </Button>
          {fileType === 'text' && (
            <Button
              onClick={onSave}
              className="h-11 px-8 bg-accent hover:bg-green-600 hover:text-white text-black font-extrabold rounded-xl transition-all active:scale-95 shadow-lg shadow-accent/10 flex items-center gap-2"
            >
              <Save size={18} /> SAVE MERGE
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
