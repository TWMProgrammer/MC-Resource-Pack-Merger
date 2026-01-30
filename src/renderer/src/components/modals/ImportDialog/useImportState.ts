import { useState, useCallback, useMemo } from 'react'
import { useAppStore } from '../../../store/useAppStore'
import { ImportItem } from './types'

export const useImportState = () => {
  const { 
    importSource, 
    sourceQueue, 
    targetPackUnzipProgress 
  } = useAppStore()

  const [items, setItems] = useState<ImportItem[]>([])
  const [conflicts, setConflicts] = useState<ImportItem[]>([])
  const [newCount, setNewCount] = useState(0)
  const [analyzing, setAnalyzing] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [localZipProgress, setLocalZipProgress] = useState<{ current: number, total: number, file: string } | null>(null)
  const [scanProgress, setScanProgress] = useState<{ current: number, total: number, file: string } | null>(null)
  
  const [importRoot, setImportRoot] = useState<string | null>(null)
  const [defaultResolution, setDefaultResolution] = useState<'skip' | 'overwrite'>('skip')
  const [tempRoot, setTempRoot] = useState<string | null>(null)
  const [targetTempRoot, setTargetTempRoot] = useState<string | null>(null)
  const [actualTarget, setActualTarget] = useState<string | null>(null)
  const [initialOpenState, setInitialOpenState] = useState<Record<string, boolean>>({})

  const zipProgress = useMemo(() => {
    if (localZipProgress) return localZipProgress
    if (importSource) {
      const source = sourceQueue.find(s => s.path === importSource)
      if (source?.status === 'unzipping' && source.unzipProgress) {
        return source.unzipProgress
      }
    }
    if (targetPackUnzipProgress) return targetPackUnzipProgress
    return null
  }, [localZipProgress, importSource, sourceQueue, targetPackUnzipProgress])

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

  return {
    items, setItems,
    conflicts, setConflicts,
    newCount, setNewCount,
    analyzing, setAnalyzing,
    error, setError,
    localZipProgress, setLocalZipProgress,
    scanProgress, setScanProgress,
    zipProgress,
    importRoot, setImportRoot,
    defaultResolution, setDefaultResolution,
    tempRoot, setTempRoot,
    targetTempRoot, setTargetTempRoot,
    actualTarget, setActualTarget,
    initialOpenState, setInitialOpenState,
    updateStats
  }
}
