export type ImportStatus = 'new' | 'identical' | 'conflict'
export type Action = 'copy' | 'skip' | 'overwrite' | 'merged' | 'none'

export interface ImportItem {
  id: string // Required for react-arborist
  path: string // Relative path
  name: string
  isDirectory: boolean
  status: ImportStatus
  action: Action
  resourceLocation?: string
  children?: ImportItem[]
  hasChanges?: boolean
  hasConflict?: boolean
  resolved?: boolean
}
