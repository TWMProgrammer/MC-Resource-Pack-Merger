export interface FileNode {
  name: string
  path: string
  isDirectory: boolean
  children?: FileNode[]
  isOpen?: boolean // For directories
  preferredViewMode?: 'code' | 'preview'
}

export interface SourcePack {
  path: string
  name?: string
  description?: any // Can be string or TextComponent
  status: 'pending' | 'unzipping' | 'analyzing' | 'merging' | 'completed' | 'error'
  error?: string
  icon?: string | null
  unzipProgress?: { current: number, total: number, file: string } | null
  unzippedPath?: string | null
}

export interface AppState {
  targetPack: string | null
  targetPackName: string | null
  targetPackDescription: any | null
  targetPackIcon: string | null
  targetPackUnzippedPath: string | null
  targetPackUnzipProgress: { current: number, total: number, file: string } | null
  sourceQueue: SourcePack[]
  activeModal: 'import' | null
  importSource: string | null
  zipProgress: { current: number, total: number, file: string } | null
  error: string | null
  isLoading: boolean

  setTargetPack: (path: string | null, icon?: string | null, name?: string | null, description?: any | null) => void
  setTargetPackUnzippedPath: (path: string | null) => void
  setTargetPackUnzipProgress: (progress: { current: number, total: number, file: string } | null) => void
  addToQueue: (path: string, icon?: string | null, name?: string | null, description?: any | null) => void
  removeFromQueue: (path: string) => void
  clearQueue: () => void
  updateSourceStatus: (path: string, status: SourcePack['status'], error?: string) => void
  updateSourceIcon: (path: string, icon: string | null) => void
  updateSourceMetadata: (path: string, name: string, description: any) => void
  setUnzipProgress: (path: string, progress: { current: number, total: number, file: string } | null) => void
  setUnzippedPath: (path: string, unzippedPath: string | null) => void
  setActiveModal: (modal: 'import' | null, source?: string) => void
  setZipProgress: (progress: { current: number, total: number, file: string } | null) => void
  setError: (error: string | null) => void
  setLoading: (loading: boolean) => void
}
