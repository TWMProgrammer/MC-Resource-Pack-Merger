import { useEffect } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { useImportState } from './useImportState'
import { useImportScanner } from './useImportScanner'
import { useImportActions } from './useImportActions'
import { useTreeManagement } from './useTreeManagement'
import { ImportItem } from './types'

export const useImportLogic = () => {
  const { 
    activeModal, 
    importSource, 
    targetPack, 
    setActiveModal
  } = useAppStore()

  const state = useImportState()
  const { scanDirectory } = useImportScanner(state.setScanProgress)
  const actions = useImportActions(
    state.importRoot,
    state.actualTarget,
    importSource,
    targetPack,
    state.items,
    state.targetTempRoot,
    state.tempRoot,
    state.setLocalZipProgress,
    setActiveModal
  )
  const tree = useTreeManagement(
    state.setItems,
    state.updateStats,
    state.setDefaultResolution
  )

  useEffect(() => {
    if (activeModal !== 'import' || !importSource || !targetPack) return

    let cleanupProgress: (() => void) | undefined

    const init = async () => {
      state.setAnalyzing(true)
      state.setItems([])
      state.setConflicts([])
      state.setNewCount(0)
      state.setError(null)
      state.setLocalZipProgress(null)
      state.setScanProgress(null)
      state.setTempRoot(null)
      state.setTargetTempRoot(null)
      state.setActualTarget(null)
      let sourcePath = importSource
      let targetPath = targetPack

      try {
        if (sourcePath.toLowerCase().endsWith('.zip')) {
          const s = useAppStore.getState()
          const sourcePack = s.sourceQueue.find(p => p.path === sourcePath)
          if (sourcePack?.unzippedPath) {
            sourcePath = sourcePack.unzippedPath
          } else {
            const tempDir = await window.api.getTempDir()
            const extractPath = `${tempDir}/rpm_import_src_${Date.now()}`

            state.setLocalZipProgress({ current: 0, total: 0, file: 'Extracting source ZIP...' })
            const result = await window.api.extractZip(sourcePath, extractPath)
            state.setLocalZipProgress(null)

            if (!result.success) {
              throw new Error(`Failed to extract Source ZIP: ${result.errors.join(', ')}`)
            }
            sourcePath = extractPath
            state.setTempRoot(extractPath)
          }
        }

        if (targetPath.toLowerCase().endsWith('.zip')) {
          const s = useAppStore.getState()
          if (s.targetPackUnzippedPath) {
            targetPath = s.targetPackUnzippedPath
          } else {
            const tempDir = await window.api.getTempDir()
            const extractPath = `${tempDir}/rpm_import_target_${Date.now()}`

            state.setLocalZipProgress({ current: 0, total: 0, file: 'Extracting target ZIP...' })
            const result = await window.api.extractZip(targetPath, extractPath)
            state.setLocalZipProgress(null)

            if (!result.success) {
              throw new Error(`Failed to extract Target ZIP: ${result.errors.join(', ')}`)
            }
            targetPath = extractPath
            state.setTargetTempRoot(extractPath)
          }
        }
        state.setActualTarget(targetPath)
        state.setImportRoot(sourcePath)

        state.setScanProgress({ current: 0, total: 0, file: 'Analyzing pack...' })
        
        const totalFiles = await window.api.countFiles(sourcePath)
        state.setScanProgress({ current: 0, total: totalFiles, file: 'Starting analysis...' })

        const scannedItems = await scanDirectory(sourcePath, targetPath, '', state.defaultResolution, { current: 0, total: totalFiles })
        state.setScanProgress(null)
        state.setItems(scannedItems)

        const openState: Record<string, boolean> = {}
        const collect = (nodes: ImportItem[]) => {
          nodes.forEach(node => {
            if (node.isDirectory) {
              const hasSubfolders = node.children?.some(c => c.isDirectory) ?? false
              openState[node.path] = !!node.hasChanges && (hasSubfolders || !!node.hasConflict)
              if (node.children) collect(node.children)
            }
          })
        }
        collect(scannedItems)
        state.setInitialOpenState(openState)

        state.updateStats(scannedItems)
        state.setAnalyzing(false)
      } catch (err) {
        state.setError(err instanceof Error ? err.message : String(err))
        state.setAnalyzing(false)
      }
    }

    init()

    return () => {
      if (cleanupProgress) cleanupProgress()
    }
  }, [activeModal, importSource, targetPack, scanDirectory])

  return {
    ...state,
    ...actions,
    ...tree
  }
}

