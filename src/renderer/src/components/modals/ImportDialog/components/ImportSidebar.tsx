import { memo } from 'react'
import { AlertTriangle, Check, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { getFileIcon } from '@/utils/fileIcons'
import { ImportItem, Action } from '../types'

interface ImportSidebarProps {
  conflicts: ImportItem[]
  analyzing: boolean
  items: ImportItem[]
  onOpenDiff: (item: ImportItem) => void
  changeAction: (id: string, action: Action) => void
  handleImport: () => void
}

export const ImportSidebar = memo(({
  conflicts,
  analyzing,
  items,
  onOpenDiff,
  changeAction,
  handleImport
}: ImportSidebarProps) => {
  return (
    <div className="w-96 flex-shrink-0 border-l border-white/5 bg-bg-darker flex flex-col overflow-hidden">
      <div className="p-6 border-b border-white/5 bg-white/[0.02]">
        <h3 className="text-sm font-black tracking-widest uppercase text-white flex items-center gap-2">
          <AlertTriangle size={16} className="text-yellow-500" />
          Conflicts ({conflicts.length})
        </h3>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-2">
          <AnimatePresence mode="popLayout">
            {conflicts.map((conflict) => (
              <motion.div
                layout
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                key={conflict.path}
                className="group p-3 rounded-lg bg-white/[0.02] border border-white/5 hover:border-yellow-500/30 hover:bg-yellow-500/[0.02] transition-all"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex-shrink-0">
                      {getFileIcon(conflict.name, false, false, "w-4 h-4 text-yellow-500/50")}
                    </div>
                    <span className="text-[11px] font-bold text-white/80 truncate">
                      {conflict.name}
                    </span>
                  </div>
                  <Badge variant="outline" className="text-[9px] h-4 border-yellow-500/20 text-yellow-500/60 uppercase">
                    Conflict
                  </Badge>
                </div>

                <p className="text-[9px] text-text-primary/30 font-medium break-all mb-3 italic leading-relaxed">
                  {conflict.path}
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onOpenDiff(conflict)}
                    className="h-7 flex-1 text-[9px] font-black uppercase tracking-widest bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 rounded-lg border border-yellow-500/10"
                  >
                    Resolve
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => changeAction(conflict.path, 'skip')}
                    className="h-7 w-7 bg-white/5 text-text-primary/40 hover:text-white rounded-lg border border-white/5"
                  >
                    <X size={12} />
                  </Button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {conflicts.length === 0 && !analyzing && (
            <div className="flex flex-col items-center justify-center py-20 text-center px-6">
              <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center text-green-500 mb-4 border border-green-500/20">
                <Check size={20} />
              </div>
              <p className="text-[10px] font-black uppercase tracking-widest text-text-primary/30">
                All conflicts resolved
              </p>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-6 border-t border-white/5 bg-white/[0.02]">
        <Button
          disabled={analyzing || conflicts.length > 0 || items.length === 0}
          onClick={handleImport}
          className={cn(
            "w-full h-12 text-xs font-black uppercase tracking-[0.2em] rounded-lg transition-all shadow-xl active:scale-[0.98]",
            conflicts.length > 0
              ? "bg-white/5 text-white/20 border border-white/5 cursor-not-allowed"
              : "bg-green-600 text-white hover:bg-green-700 shadow-green-600/20 border-t border-white/20"
          )}
        >
          {analyzing ? 'Analyzing...' :
            conflicts.length > 0 ? `${conflicts.length} Conflicts Left` :
              'Confirm Merge'}
        </Button>
        {conflicts.length > 0 && (
          <p className="text-[9px] text-center mt-3 font-black uppercase tracking-widest text-yellow-500/50 animate-pulse">
            Resolve all conflicts to proceed
          </p>
        )}
      </div>
    </div>
  )
})
