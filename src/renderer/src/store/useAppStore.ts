import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface FileNode {
  name: string
  path: string
  isDirectory: boolean
  children?: FileNode[]
  isOpen?: boolean // For directories
  preferredViewMode?: 'code' | 'preview'
}

export interface Keybinds {
  [key: string]: string
}

export interface Settings {
  keybinds: Keybinds
}

export const DEFAULT_KEYBINDS: Keybinds = {
  'undo': 'Ctrl+Z',
  'redo': 'Ctrl+Y',
  'copy': 'Ctrl+C',
  'paste': 'Ctrl+V',
  'cut': 'Ctrl+X',
  'tool_pen': 'P',
  'tool_eraser': 'E',
  'tool_fill': 'F',
  'tool_select': 'S',
  'tool_pipette': 'I',
  'delete': 'Delete'
}

export interface SourcePack {
  path: string
  status: 'pending' | 'analyzing' | 'merging' | 'completed' | 'error'
  error?: string
}

interface AppState {
  targetPack: string | null
  sourceQueue: SourcePack[]
  activeModal: 'import' | 'settings' | null
  importSource: string | null
  zipProgress: { current: number, total: number, file: string } | null
  error: string | null
  settings: Settings
  isLoading: boolean

  setTargetPack: (path: string | null) => void
  addToQueue: (path: string) => void
  removeFromQueue: (path: string) => void
  clearQueue: () => void
  updateSourceStatus: (path: string, status: SourcePack['status'], error?: string) => void
  setActiveModal: (modal: 'import' | 'settings' | null, source?: string) => void
  setZipProgress: (progress: { current: number, total: number, file: string } | null) => void
  setError: (error: string | null) => void
  setLoading: (loading: boolean) => void
  updateSettings: (settings: Partial<Settings>) => void
  resetKeybinds: () => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      targetPack: null,
      sourceQueue: [],
      activeModal: null,
      importSource: null,
      zipProgress: null,
      error: null,
      settings: {
        keybinds: DEFAULT_KEYBINDS
      },
      isLoading: false,
      
      setTargetPack: (path) => set({ targetPack: path }),
      addToQueue: (path) => set((state) => ({ 
        sourceQueue: state.sourceQueue.some(p => p.path === path) 
          ? state.sourceQueue 
          : [...state.sourceQueue, { path, status: 'pending' }] 
      })),
      removeFromQueue: (path) => set((state) => ({ 
        sourceQueue: state.sourceQueue.filter(p => p.path !== path) 
      })),
      clearQueue: () => set({ sourceQueue: [] }),
      updateSourceStatus: (path, status, error) => set((state) => ({
        sourceQueue: state.sourceQueue.map(p => 
          p.path === path ? { ...p, status, error } : p
        )
      })),
      setActiveModal: (modal, source) => set({ activeModal: modal, importSource: source || null }),
      setZipProgress: (progress) => set({ zipProgress: progress }),
      setError: (error) => set({ error }),
      setLoading: (loading) => set({ isLoading: loading }),

      updateSettings: (newSettings) => set((state) => ({
        settings: { ...state.settings, ...newSettings }
      })),
      resetKeybinds: () => set((state) => ({
        settings: { ...state.settings, keybinds: DEFAULT_KEYBINDS }
      })),
    }),
    {
      name: 'rpm-merger-storage',
      partialize: (state) => ({ 
        settings: state.settings,
        targetPack: state.targetPack
      }),
    }
  )
)
