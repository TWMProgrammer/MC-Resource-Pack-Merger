export interface DiffViewerProps {
  currentPath: string
  importPath: string
  importRoot?: string
  relPath?: string
  onClose: () => void
  onResolve: (action: 'overwrite' | 'skip' | 'merged') => void
}

export type MergeBlock = {
  id: number
  type: 'equal' | 'conflict' | 'addition' | 'removal'
  current?: any
  incoming?: any
  key?: string
  isJsonBlock?: boolean
  choice?: 'current' | 'incoming' | 'both' | 'both-current-first' | 'both-incoming-first' | 'manual'
  subConflicts?: SubConflict[]
}

export type SubConflict = {
  key: string
  type: 'equal' | 'conflict' | 'addition' | 'removal'
  current?: any
  incoming?: any
  choice: 'current' | 'incoming' | 'both'
}

export type FileType = 'text' | 'image' | 'binary'
