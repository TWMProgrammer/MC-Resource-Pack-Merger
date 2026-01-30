import { Tree } from 'react-arborist'
import { ImportNode } from '../ImportNode'
import { ImportItem, Action } from '../types'

interface ImportTreeProps {
  items: ImportItem[]
  treeHeight: number
  initialOpenState: Record<string, boolean>
  importRoot: string | null
  actualTarget: string | null
  onOpenDiff: (item: ImportItem) => void
  changeAction: (id: string, action: Action) => void
  onHoverImage: (path: string | null, x: number, y: number) => void
}

export const ImportTree = ({
  items,
  treeHeight,
  initialOpenState,
  importRoot,
  actualTarget,
  onOpenDiff,
  changeAction,
  onHoverImage
}: ImportTreeProps) => {
  return (
    <div className="flex-1 overflow-hidden bg-[#080808]">
      <Tree
        data={items}
        idAccessor="id"
        width="100%"
        height={treeHeight}
        indent={24}
        rowHeight={48}
        initialOpenState={initialOpenState}
      >
        {(props) => (
          <ImportNode
            {...props}
            onOpenDiff={onOpenDiff}
            onChangeAction={changeAction}
            importRoot={importRoot}
            actualTarget={actualTarget}
            onHoverImage={onHoverImage}
          />
        )}
      </Tree>
    </div>
  )
}
