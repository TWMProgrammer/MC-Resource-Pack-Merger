import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { AppState } from './types'
import { DEFAULT_KEYBINDS } from './constants'

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      targetPack: null,
      targetPackIcon: null,
      targetPackUnzippedPath: null,
      targetPackUnzipProgress: null,
      sourceQueue: [],
      activeModal: null,
      importSource: null,
      zipProgress: null,
      error: null,
      settings: {
        keybinds: DEFAULT_KEYBINDS
      },
      isLoading: false,
      
      setTargetPack: (path, icon) => set((state) => {
        if (state.targetPackUnzippedPath && state.targetPack !== path) {
          window.api.remove(state.targetPackUnzippedPath)
            .then(() => console.log(`Successfully deleted temp folder: ${state.targetPackUnzippedPath}`))
            .catch(console.error)
        }
        return { 
          targetPack: path, 
          targetPackIcon: icon || null,
          targetPackUnzippedPath: state.targetPack === path ? state.targetPackUnzippedPath : null,
          targetPackUnzipProgress: state.targetPack === path ? state.targetPackUnzipProgress : null
        }
      }),
      setTargetPackUnzippedPath: (path) => set({ targetPackUnzippedPath: path }),
      setTargetPackUnzipProgress: (progress) => set({ targetPackUnzipProgress: progress }),
      addToQueue: (path, icon) => set((state) => ({ 
        sourceQueue: state.sourceQueue.some(p => p.path === path) 
          ? state.sourceQueue 
          : [...state.sourceQueue, { path, status: 'pending', icon: icon || null }] 
      })),
      removeFromQueue: (path) => set((state) => {
        const pack = state.sourceQueue.find(p => p.path === path)
        if (pack?.unzippedPath) {
          window.api.remove(pack.unzippedPath)
            .then(() => console.log(`Successfully deleted temp folder: ${pack.unzippedPath}`))
            .catch(console.error)
        }
        return { 
          sourceQueue: state.sourceQueue.filter(p => p.path !== path) 
        }
      }),
      clearQueue: () => set((state) => {
        state.sourceQueue.forEach(p => {
          if (p.unzippedPath) {
            window.api.remove(p.unzippedPath)
              .then(() => console.log(`Successfully deleted temp folder: ${p.unzippedPath}`))
              .catch(console.error)
          }
        })
        return { sourceQueue: [] }
      }),
      updateSourceStatus: (path, status, error) => set((state) => ({
        sourceQueue: state.sourceQueue.map(p => 
          p.path === path ? { ...p, status, error } : p
        )
      })),
      updateSourceIcon: (path, icon) => set((state) => ({
        sourceQueue: state.sourceQueue.map(p => 
          p.path === path ? { ...p, icon } : p
        )
      })),
      setUnzipProgress: (path, progress) => set((state) => ({
        sourceQueue: state.sourceQueue.map(p =>
          p.path === path ? { ...p, unzipProgress: progress } : p
        )
      })),
      setUnzippedPath: (path, unzippedPath) => set((state) => ({
        sourceQueue: state.sourceQueue.map(p =>
          p.path === path ? { ...p, unzippedPath } : p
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
      }),
    }
  )
)
