import { useState, useEffect, useCallback } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { ImportItem, ImportStatus, Action } from './types'
import { isDeepEqual } from './utils'

export const useImportLogic = () => {
  const { 
    activeModal, 
    importSource, 
    targetPack, 
    sourceQueue, 
    setActiveModal,
    targetPackUnzippedPath,
    targetPackUnzipProgress
  } = useAppStore()
  const [items, setItems] = useState<ImportItem[]>([])
  const [conflicts, setConflicts] = useState<ImportItem[]>([])
  const [newCount, setNewCount] = useState(0)
  const [analyzing, setAnalyzing] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [zipProgress, setZipProgress] = useState<{ current: number, total: number, file: string } | null>(null)
  const [scanProgress, setScanProgress] = useState<{ current: number, total: number, file: string } | null>(null)
  const [importRoot, setImportRoot] = useState<string | null>(null)
  const [defaultResolution, setDefaultResolution] = useState<'skip' | 'overwrite'>('skip')
  const [tempRoot, setTempRoot] = useState<string | null>(null)
  const [targetTempRoot, setTargetTempRoot] = useState<string | null>(null)
  const [actualTarget, setActualTarget] = useState<string | null>(null)
  const [initialOpenState, setInitialOpenState] = useState<Record<string, boolean>>({})

  const updateStats = useCallback((currentItems: ImportItem[]) => {
    const conflictList: ImportItem[] = []
    let nCount = 0
    const collect = (nodes: ImportItem[]) => {
      nodes.forEach(node => {
        if (node.status === 'conflict' && !node.isDirectory && !node.resolved && node.action !== 'merged') {
          conflictList.push(node)
        }
        if (node.status === 'new' && !node.isDirectory) {
          nCount++
        }
        if (node.children) collect(node.children)
      })
    }
    collect(currentItems)
    setConflicts(conflictList)
    setNewCount(nCount)
  }, [])

  const scanDirectory = useCallback(async (
    sourceRoot: string,
    targetRoot: string,
    relPath: string,
    res: 'skip' | 'overwrite',
    progress?: { current: number; total: number }
  ): Promise<ImportItem[]> => {
    const currentPath = relPath ? `${sourceRoot}/${relPath}` : sourceRoot
    let entries: { name: string; isDirectory: boolean; path: string }[] = []

    try {
      entries = await window.api.readDir(currentPath)
    } catch (err) {
      return []
    }

    const items: ImportItem[] = []

    for (const entry of entries) {
      const entryRelPath = relPath ? `${relPath}/${entry.name}` : entry.name
      const targetPath = `${targetRoot}/${entryRelPath}`

      if (!entry.isDirectory && progress) {
        progress.current++
        setScanProgress({
          current: progress.current,
          total: progress.total,
          file: entryRelPath
        })
      }

      let status: ImportStatus = 'new'
      const exists = await window.api.exists(targetPath)
      let identical = false

      if (exists) {
        try {
          if (!entry.isDirectory) {
            const sourceFilePath = `${sourceRoot}/${entryRelPath}`
            const targetContent = await window.api.readFile(targetPath, 'binary')
            const sourceContent = await window.api.readFile(sourceFilePath, 'binary')

            if (targetContent === sourceContent) {
              identical = true
            } else if (entry.name.endsWith('.json') || entry.name.endsWith('.mcmeta')) {
              try {
                const targetText = await window.api.readFile(targetPath, 'text')
                const sourceText = await window.api.readFile(sourceFilePath, 'text')
                const targetJson = JSON.parse(targetText)
                const sourceJson = JSON.parse(sourceText)
                if (isDeepEqual(targetJson, sourceJson)) {
                  identical = true
                }
              } catch (e) { }
            }
          }
        } catch (e) { }
        status = identical ? 'identical' : 'conflict'
      }

      const children = entry.isDirectory
        ? await scanDirectory(sourceRoot, targetRoot, entryRelPath, res, progress)
        : undefined

      let hasChanges = false
      let hasConflict = false

      if (entry.isDirectory) {
        hasConflict = children?.some(c => c.status === 'conflict') ?? false
        hasChanges = status === 'new' || (children?.some(c => c.status === 'new' || c.hasChanges) ?? false)

        if (hasConflict) {
          status = 'conflict'
        } else if (hasChanges) {
          status = 'new'
        } else {
          status = 'identical'
        }
      } else {
        hasChanges = status !== 'identical'
        hasConflict = status === 'conflict'
      }

      const item: ImportItem = {
        id: entryRelPath,
        path: entryRelPath,
        name: entry.name,
        isDirectory: entry.isDirectory,
        status,
        action: status === 'conflict' ? res : (status === 'identical' ? 'skip' : 'copy'),
        children,
        hasChanges,
        hasConflict
      }

      items.push(item)
    }

    return items
  }, [])

  useEffect(() => {
    if (activeModal !== 'import' || !importSource || !targetPack) return

    let cleanupProgress: (() => void) | undefined

    const init = async () => {
      setAnalyzing(true)
      setItems([])
      setConflicts([])
      setNewCount(0)
      setError(null)
      setZipProgress(null)
      setScanProgress(null)
      setTempRoot(null)
      setTargetTempRoot(null)
      setActualTarget(null)
      let sourcePath = importSource
      let targetPath = targetPack

      try {
        if (sourcePath.toLowerCase().endsWith('.zip')) {
          const source = sourceQueue.find(s => s.path === sourcePath)
          
          if (source?.unzippedPath) {
            console.log(`[import] source already unzipped at: ${source.unzippedPath}`)
            sourcePath = source.unzippedPath
            // DO NOT setTempRoot(sourcePath) because we don't want to delete it on close
          } else {
            // Check if it's currently unzipping in background
            if (source?.status === 'unzipping') {
              console.log(`[import] source is unzipping in background, waiting...`)
              // Sync zip progress with the one from store
              cleanupProgress = window.api.onZipProgress((progress) => {
                if (progress.path === sourcePath) {
                  setZipProgress(progress)
                }
              })
              
              // We need to wait for it to finish. 
              // We can poll the store or just wait for the status to change.
              // For simplicity, let's just wait until source.unzippedPath is available
              while (true) {
                const currentSource = useAppStore.getState().sourceQueue.find(s => s.path === sourcePath)
                if (currentSource?.unzippedPath) {
                  sourcePath = currentSource.unzippedPath
                  // DO NOT setTempRoot(sourcePath)
                  break
                }
                if (currentSource?.status === 'error') {
                  throw new Error(currentSource.error || 'Failed to unzip source pack')
                }
                await new Promise(resolve => setTimeout(resolve, 500))
              }
            } else {
              // Not unzipping and no unzipped path, start unzipping now (fallback)
              cleanupProgress = window.api.onZipProgress((progress) => {
                if (progress.path === sourcePath) {
                  setZipProgress(progress)
                }
              })

              const tempDir = await window.api.getTempDir()
              const extractPath = `${tempDir}/rpm_import_src_${Date.now()}`
              const result = await window.api.extractZip(sourcePath, extractPath)

              if (!result.success) {
                throw new Error(`Failed to extract Source ZIP: ${result.errors.join(', ')}`)
              }
              console.log(`[import] source zip extracted: ${sourcePath}`)
              sourcePath = extractPath
              setTempRoot(extractPath)
            }
          }
          
          if (cleanupProgress) cleanupProgress()
          setZipProgress(null)
        }

        if (targetPath.toLowerCase().endsWith('.zip')) {
          if (targetPackUnzippedPath) {
            console.log(`[import] target already unzipped at: ${targetPackUnzippedPath}`)
            targetPath = targetPackUnzippedPath
            // DO NOT setTargetTempRoot(targetPath)
          } else {
            // Check if it's currently unzipping in background
            if (targetPackUnzipProgress || !targetPackUnzippedPath) {
               console.log(`[import] target is unzipping in background, waiting...`)
               // Sync zip progress
               const cleanupTargetProgress = window.api.onZipProgress((progress) => {
                 if (progress.path === targetPack) {
                   setZipProgress(progress)
                 }
               })

               while (true) {
                 const currentState = useAppStore.getState()
                 if (currentState.targetPackUnzippedPath) {
                   targetPath = currentState.targetPackUnzippedPath
                   // DO NOT setTargetTempRoot(targetPath)
                   break
                 }
                 // If target pack changed while waiting, we should probably abort or handle it
                 if (currentState.targetPack !== targetPack) {
                   throw new Error('Target pack changed during extraction')
                 }
                 await new Promise(resolve => setTimeout(resolve, 500))
               }
               cleanupTargetProgress()
            } else {
              // Fallback
              const tempDir = await window.api.getTempDir()
              const extractPath = `${tempDir}/rpm_import_target_${Date.now()}`

              setZipProgress({ current: 0, total: 0, file: 'Extracting target ZIP...' })
              const result = await window.api.extractZip(targetPath, extractPath)
              setZipProgress(null)

              if (!result.success) {
                throw new Error(`Failed to extract Target ZIP: ${result.errors.join(', ')}`)
              }
              console.log(`[import] target zip extracted: ${targetPath}`)
              targetPath = extractPath
              setTargetTempRoot(extractPath)
            }
          }
        }
        setActualTarget(targetPath)
        setImportRoot(sourcePath)

        let adjustedRoot = sourcePath
        const hasMeta = await window.api.exists(`${sourcePath}/pack.mcmeta`)

        if (!hasMeta) {
          const entries = await window.api.readDir(sourcePath)
          if (entries.length === 1 && entries[0].isDirectory) {
            const nestedPath = `${sourcePath}/${entries[0].name}`
            if (await window.api.exists(`${nestedPath}/pack.mcmeta`)) {
              adjustedRoot = nestedPath
              setImportRoot(adjustedRoot)
            }
          }
        }

        setScanProgress({ current: 0, total: 0, file: 'Counting files...' })
        const totalFiles = await window.api.countFiles(adjustedRoot)
        setScanProgress({ current: 0, total: totalFiles, file: 'Starting analysis...' })

        const scannedItems = await scanDirectory(adjustedRoot, targetPath, '', defaultResolution, { current: 0, total: totalFiles })
        setScanProgress(null)
        setItems(scannedItems)

        const state: Record<string, boolean> = {}
        const collect = (nodes: ImportItem[]) => {
          nodes.forEach(node => {
            if (node.isDirectory) {
              const hasSubfolders = node.children?.some(c => c.isDirectory) ?? false
              state[node.path] = !!node.hasChanges && (hasSubfolders || !!node.hasConflict)
              if (node.children) collect(node.children)
            }
          })
        }
        collect(scannedItems)
        setInitialOpenState(state)

        updateStats(scannedItems)
        console.log(`[import] analysis complete: ${scannedItems.length} items found`)
        setAnalyzing(false)
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
        setAnalyzing(false)
      }
    }

    init()

    return () => {
      if (cleanupProgress) cleanupProgress()
    }
  }, [activeModal, importSource, targetPack])

  const handleImport = async () => {
    if (!importRoot || !actualTarget || !importSource || !targetPack) return

    const updateSourceStatus = useAppStore.getState().updateSourceStatus
    updateSourceStatus(importSource, 'merging')

    const processItem = async (item: ImportItem) => {
      const sourcePath = `${importRoot}/${item.path}`
      const targetPath = `${actualTarget}/${item.path}`

      if (item.action === 'skip' || item.action === 'merged') return

      if (item.isDirectory) {
        if (item.status === 'new') {
          await window.api.copyDir(sourcePath, targetPath)
          return
        }
      } else {
        if (item.action === 'overwrite' || item.action === 'copy') {
          await window.api.copyFile(sourcePath, targetPath)
        }
      }

      if (item.children) {
        for (const child of item.children) {
          await processItem(child)
        }
      }
    }

    try {
      for (const item of items) {
        await processItem(item)
      }

      if (targetTempRoot) {
        setZipProgress({ current: 0, total: 0, file: 'Updating target ZIP...' })
        await window.api.createZip(targetTempRoot, targetPack)
        setZipProgress(null)
      }

      updateSourceStatus(importSource, 'completed')
      if (tempRoot) await window.api.remove(tempRoot)
      if (targetTempRoot) await window.api.remove(targetTempRoot)
      setActiveModal(null)
    } catch (e) {
      updateSourceStatus(importSource, 'error', String(e))
      alert('Error during import: ' + e)
    }
  }

  const refreshTreeStatus = useCallback((nodes: ImportItem[]): ImportItem[] => {
    return nodes.map(node => {
      if (!node.isDirectory || !node.children) return node

      const updatedChildren = refreshTreeStatus(node.children)

      // A folder is "conflict" (yellow) if ANY child is an unresolved conflict
      const hasUnresolvedConflict = updatedChildren.some(c =>
        (c.status === 'conflict' && !c.resolved)
      )

      // A folder is "new" (green) if it has changes and no unresolved conflicts
      const hasChanges = node.status === 'new' || updatedChildren.some(c =>
        c.status === 'new' || c.hasChanges
      )

      // Cascade action UP: if all children have the same action, folder gets that action
      const firstAction = updatedChildren[0]?.action
      const allSameAction = updatedChildren.every(c => c.action === firstAction)
      let newAction = node.action
      if (allSameAction && firstAction) {
        newAction = firstAction
      }

      let newStatus: ImportStatus = node.status
      if (hasUnresolvedConflict) {
        newStatus = 'conflict'
      } else if (hasChanges) {
        // If all children are resolved, the status should follow the action
        if (newAction === 'overwrite') {
          newStatus = 'conflict'
        } else if (newAction === 'copy') {
          newStatus = 'new'
        } else if (newAction === 'skip') {
          newStatus = 'identical'
        } else {
          newStatus = 'new'
        }
      } else {
        newStatus = 'identical'
      }

      return {
        ...node,
        children: updatedChildren,
        status: newStatus,
        action: newAction,
        hasConflict: hasUnresolvedConflict,
        hasChanges: hasChanges,
        resolved: !hasUnresolvedConflict && node.status === 'conflict' ? true : node.resolved
      }
    })
  }, [])

  const handleDiffResolve = (itemPath: string, action: 'overwrite' | 'skip' | 'merged') => {
    const updateTree = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        if (node.path === itemPath) {
          return { ...node, action, resolved: true }
        }
        if (node.children) {
          return { ...node, children: updateTree(node.children) }
        }
        return node
      })
    }
    const updated = updateTree(items)
    const newItems = refreshTreeStatus(updated)
    setItems(newItems)
    updateStats(newItems)
  }

  const changeAction = (itemPath: string, action: Action) => {
    const updateTree = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        if (node.path === itemPath) {
          const resolved = node.status === 'conflict' ? true : node.resolved
          
          // Cascade DOWN: update all children to the same action
          const updatedNode = { ...node, action, resolved }
          if (updatedNode.children) {
            const cascadeDown = (children: ImportItem[]): ImportItem[] => {
              return children.map(child => ({
                ...child,
                action,
                resolved: child.status === 'conflict' ? true : child.resolved,
                children: child.children ? cascadeDown(child.children) : undefined
              }))
            }
            updatedNode.children = cascadeDown(updatedNode.children)
          }
          return updatedNode
        }
        if (node.children) {
          return { ...node, children: updateTree(node.children) }
        }
        return node
      })
    }
    const updated = updateTree(items)
    const newItems = refreshTreeStatus(updated)
    setItems(newItems)
    updateStats(newItems)
  }

  const updateDefaultResolution = (res: 'skip' | 'overwrite') => {
    setDefaultResolution(res)
    const updateTree = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        if (node.status === 'conflict') {
          return { ...node, action: res, resolved: true }
        }
        if (node.children) {
          return { ...node, children: updateTree(node.children) }
        }
        return node
      })
    }
    const updated = updateTree(items)
    const newItems = refreshTreeStatus(updated)
    setItems(newItems)
    updateStats(newItems)
  }

  const handleClose = async () => {
    if (importSource) {
      const source = useAppStore.getState().sourceQueue.find(s => s.path === importSource)
      if (source && source.status === 'analyzing') {
        useAppStore.getState().updateSourceStatus(importSource, 'pending')
      }
    }
    if (tempRoot) await window.api.remove(tempRoot)
    if (targetTempRoot) await window.api.remove(targetTempRoot)
    setActiveModal(null)
  }

  return {
    items,
    conflicts,
    newCount,
    analyzing,
    error,
    zipProgress,
    scanProgress,
    importRoot,
    actualTarget,
    defaultResolution,
    initialOpenState,
    handleImport,
    handleDiffResolve,
    changeAction,
    updateDefaultResolution,
    handleClose
  }
}
