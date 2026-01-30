import { memo } from 'react'
import { NodeApi } from 'react-arborist'
import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { ImportItem } from './types'
import { isImageFile } from './utils'
import { getFileIcon } from '@/utils/fileIcons'
import { renderMinecraftText } from '@/utils/minecraftColors'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'

interface ImportNodeProps {
  node: NodeApi<ImportItem>
  style: React.CSSProperties
  dragHandle?: any
  onOpenDiff: (item: ImportItem) => void
  onChangeAction: (itemPath: string, action: ImportItem['action']) => void
  importRoot: string | null
  actualTarget: string | null
  onHoverImage: (paths: { import: string, current: string | null, relPath?: string } | null, x: number, y: number) => void
}

export const ImportNode = memo(({ node, style, dragHandle, onOpenDiff, onChangeAction, importRoot, actualTarget, onHoverImage }: ImportNodeProps) => {
  const item = node.data
  const isConflict = item.status === 'conflict'
  const isNew = item.status === 'new'
  const isIdentical = item.status === 'identical'
  const isImage = isImageFile(item.name)

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isImage && !item.isDirectory && importRoot) {
      onHoverImage({
        import: `${importRoot}/${item.path}`,
        relPath: item.path,
        current: actualTarget ? `${actualTarget}/${item.path}` : null
      }, e.clientX, e.clientY)
    }
  }

  const handleMouseLeave = () => {
    onHoverImage(null, 0, 0)
  }

  return (
    <div
      style={style}
      ref={dragHandle}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        "flex items-center py-1 px-4 group select-none transition-all duration-200 rounded-lg mx-4 my-1.5",
        node.isSelected ? "bg-accent/10 shadow-inner" : "hover:bg-white/5"
      )}
    >
      <div
        className="mr-2 w-6 h-6 flex items-center justify-center cursor-pointer hover:bg-white/10 rounded-lg transition-colors"
        onClick={(e) => {
          e.stopPropagation()
          node.toggle()
        }}
      >
        {item.isDirectory && (
          <motion.div
            animate={{ rotate: node.isOpen ? 90 : 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <ChevronRight size={16} className="text-text-primary/40" />
          </motion.div>
        )}
      </div>

      <div className="mr-3 flex-shrink-0">
        {getFileIcon(item.name, item.isDirectory, false, cn(
          "w-5 h-5 transition-all duration-300",
          isNew && "text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,0.3)]",
          isConflict && "text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.3)]",
          isIdentical && "text-text-primary/20"
        ))}
      </div>

      <div className="flex flex-col flex-1 min-w-0 mr-4">
        <span className={cn(
          "truncate text-sm font-bold tracking-tight transition-colors",
          isNew && "text-green-400/90",
          isConflict && "text-yellow-400/90",
          isIdentical && "text-text-primary/40"
        )}>
          {renderMinecraftText(item.name)}
        </span>
      </div>

      <div className="flex items-center gap-2 transition-all duration-200">
        {isConflict && !item.isDirectory && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenDiff(item)}
            className={cn(
              "h-7 px-4 text-[10px] font-black rounded-lg transition-all active:scale-95 shadow-lg uppercase tracking-widest border",
              item.resolved
                ? "bg-green-500/10 text-green-500 hover:bg-green-500/20 hover:text-green-400 border-green-500/20 shadow-green-500/5"
                : "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 hover:text-yellow-400 border-yellow-500/20 shadow-yellow-500/5"
            )}
          >
            {item.resolved ? 'Resolved' : 'Resolve'}
          </Button>
        )}

        <div className={cn(
          "flex items-center bg-white/5 rounded-lg p-1 gap-1 border border-white/5 transition-opacity duration-200",
          item.resolved && !isImage && "opacity-50 pointer-events-none"
        )}>
          <Button
            variant="ghost"
            size="sm"
            disabled={item.resolved && !isImage}
            onClick={() => onChangeAction(item.path, 'skip')}
            className={cn(
              "h-7 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95",
              item.action === 'skip' ? "bg-white/10 text-white shadow-sm" : "text-white/40 hover:text-white/60 hover:bg-white/5"
            )}
          >
            Skip
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={(item.resolved && !isImage) || isConflict}
            onClick={() => onChangeAction(item.path, 'copy')}
            className={cn(
              "h-7 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95",
              item.action === 'copy' ? "bg-green-500/20 text-green-400 shadow-sm" : "text-white/40 hover:text-white/60 hover:bg-white/5"
            )}
          >
            Copy
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={(item.resolved && !isImage) || isNew}
            onClick={() => onChangeAction(item.path, 'overwrite')}
            className={cn(
              "h-7 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95",
              item.action === 'overwrite' ? "bg-yellow-500/20 text-yellow-400 shadow-sm" : "text-white/40 hover:text-white/60 hover:bg-white/5"
            )}
          >
            Overwrite
          </Button>
          {item.action === 'merged' && (
            <div className="h-7 px-3 flex items-center text-[9px] font-black uppercase tracking-widest rounded-lg bg-blue-500/20 text-blue-400 shadow-sm">
              Merged
            </div>
          )}
        </div>
      </div>
    </div>
  )
})
