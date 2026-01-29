import { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import * as Diff from 'diff'
import { MergeBlock, FileType, SubConflict } from './types'
import { logicalJsonDiff } from './jsonDiff'
import { getJoinedContent } from './contentMerge'

export const useDiffLogic = (
  currentPath: string, 
  importPath: string, 
  onResolve: (action: 'overwrite' | 'skip' | 'merged') => void
) => {
  const [loading, setLoading] = useState(true)
  const [blocks, setBlocks] = useState<MergeBlock[]>([])
  const [fileType, setFileType] = useState<FileType>('text')
  const [error, setError] = useState<string | null>(null)
  const [isJson, setIsJson] = useState(false)

  const [currentSize, setCurrentSize] = useState(0)
  const [importSize, setImportSize] = useState(0)
  const [currentImgData, setCurrentImgData] = useState<string | null>(null)
  const [importImgData, setImportImgData] = useState<string | null>(null)

  const leftScrollRef = useRef<HTMLDivElement>(null)
  const rightScrollRef = useRef<HTMLDivElement>(null)
  const isSyncingRef = useRef(false)

  const handleScroll = useCallback((source: 'left' | 'right') => {
    if (isSyncingRef.current) return

    const sourceEl = source === 'left' ? leftScrollRef.current : rightScrollRef.current
    const targetEl = source === 'left' ? rightScrollRef.current : leftScrollRef.current

    if (!sourceEl || !targetEl) return

    isSyncingRef.current = true
    const scrollPercentage = sourceEl.scrollTop / (sourceEl.scrollHeight - sourceEl.clientHeight)
    targetEl.scrollTop = scrollPercentage * (targetEl.scrollHeight - targetEl.clientHeight)

    setTimeout(() => {
      isSyncingRef.current = false
    }, 50)
  }, [])

  const loadContent = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const ext = currentPath.split('.').pop()?.toLowerCase()
      const isImage = ['png', 'jpg', 'jpeg', 'tga', 'gif'].includes(ext || '')

      if (isImage) {
        setFileType('image')
        const cContent = await window.api.readFile(currentPath, 'binary')
        const iContent = await window.api.readFile(importPath, 'binary')

        setCurrentSize(Math.round(cContent.length * 0.75))
        setImportSize(Math.round(iContent.length * 0.75))

        setCurrentImgData(`data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${cContent}`)
        setImportImgData(`data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${iContent}`)
      } else {
        try {
          let cContent = await window.api.readFile(currentPath, 'text')
          let iContent = await window.api.readFile(importPath, 'text')

          let cObj, iObj;
          let parseSuccess = false;
          try {
            cObj = JSON.parse(cContent)
            iObj = JSON.parse(iContent)
            parseSuccess = true;
            setIsJson(true)
          } catch (e) { }

          if (parseSuccess && cObj && iObj) {
            try {
              const logicalBlocks = logicalJsonDiff(cObj, iObj)
              if (logicalBlocks) {
                setBlocks(logicalBlocks)
                setFileType('text')
                setLoading(false)
                return
              }
              cContent = JSON.stringify(cObj, null, 2)
              iContent = JSON.stringify(iObj, null, 2)
            } catch (e) {
              console.warn('Failed to process JSON for diff, showing raw text:', e)
            }
          }

          const diff = Diff.diffLines(cContent, iContent)
          const mergedBlocks: MergeBlock[] = []
          let id = 0
          let currentConflict: MergeBlock | null = null

          diff.forEach(part => {
            if (part.added) {
              if (currentConflict) {
                currentConflict.incoming = part.value
                mergedBlocks.push(currentConflict)
                currentConflict = null
              } else {
                mergedBlocks.push({
                  id: id++,
                  type: 'conflict',
                  current: '',
                  incoming: part.value,
                  choice: 'incoming'
                })
              }
            } else if (part.removed) {
              if (currentConflict) mergedBlocks.push(currentConflict)
              currentConflict = {
                id: id++,
                type: 'conflict',
                current: part.value,
                incoming: '',
                choice: 'current'
              }
            } else {
              if (currentConflict) {
                mergedBlocks.push(currentConflict)
                currentConflict = null
              }
              mergedBlocks.push({
                id: id++,
                type: 'equal',
                current: part.value
              })
            }
          })
          if (currentConflict) mergedBlocks.push(currentConflict)

          setBlocks(mergedBlocks)
          setFileType('text')
        } catch (e) {
          setFileType('binary')
          const cContent = await window.api.readFile(currentPath, 'binary')
          const iContent = await window.api.readFile(importPath, 'binary')
          setCurrentSize(cContent.length)
          setImportSize(iContent.length)
        }
      }
    } catch (e) {
      setError(String(e))
    } finally {
      setLoading(false)
    }
  }, [currentPath, importPath])

  useEffect(() => {
    const lowPath = currentPath.toLowerCase()
    setIsJson(
      lowPath.endsWith('.json') ||
      lowPath.endsWith('.mcmeta') ||
      lowPath.endsWith('.model') ||
      lowPath.endsWith('.jpm')
    )
    loadContent()
  }, [currentPath, importPath, loadContent])

  const handleChoice = (id: number, choice: MergeBlock['choice']) => {
    if (!choice) return
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, choice } : b))
  }

  const handleSubChoice = (blockId: number, subKey: string, choice: SubConflict['choice']) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId || !b.subConflicts) return b
      return {
        ...b,
        choice: 'manual',
        subConflicts: b.subConflicts.map(sc => sc.key === subKey ? { ...sc, choice } : sc)
      }
    }))
  }

  const handleMoveSub = (blockId: number, fromIndex: number, toIndex: number) => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId || !b.subConflicts) return b
      const newSub = [...b.subConflicts]
      const [removed] = newSub.splice(fromIndex, 1)
      newSub.splice(toIndex, 0, removed)
      return { ...b, choice: 'manual', subConflicts: newSub }
    }))
  }

  const handleReorderSub = (blockId: number, subKey: string, direction: 'up' | 'down') => {
    setBlocks(prev => prev.map(b => {
      if (b.id !== blockId || !b.subConflicts) return b
      const index = b.subConflicts.findIndex(sc => sc.key === subKey)
      if (index === -1) return b

      const newSub = [...b.subConflicts]
      if (direction === 'up' && index > 0) {
        [newSub[index], newSub[index - 1]] = [newSub[index - 1], newSub[index]]
      } else if (direction === 'down' && index < newSub.length - 1) {
        [newSub[index], newSub[index + 1]] = [newSub[index + 1], newSub[index]]
      } else {
        return b
      }

      return { ...b, choice: 'manual', subConflicts: newSub }
    }))
  }

  const handleSave = async () => {
    if (fileType !== 'text') return
    const finalContent = getJoinedContent(blocks, fileType, isJson)
    try {
      await window.api.writeFile(currentPath, finalContent)
      onResolve('merged')
    } catch (e) {
      alert('Failed to save file: ' + e)
    }
  }

  const previewContent = useMemo(() => {
    return getJoinedContent(blocks, fileType, isJson)
  }, [blocks, fileType, isJson])

  return {
    loading,
    blocks,
    setBlocks,
    fileType,
    error,
    isJson,
    currentSize,
    importSize,
    currentImgData,
    importImgData,
    leftScrollRef,
    rightScrollRef,
    handleScroll,
    handleChoice,
    handleSubChoice,
    handleMoveSub,
    handleReorderSub,
    handleSave,
    previewContent
  }
}
