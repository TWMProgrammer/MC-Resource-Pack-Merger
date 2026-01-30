import { useState, useEffect, useCallback } from 'react'
import * as Diff from 'diff'
import { MergeBlock, FileType } from './types'
import { logicalJsonDiff } from './jsonDiff'

export const useDiffContent = (currentPath: string, importPath: string, importRoot?: string, relPath?: string) => {
  const [loading, setLoading] = useState(true)
  const [blocks, setBlocks] = useState<MergeBlock[]>([])
  const [fileType, setFileType] = useState<FileType>('text')
  const [error, setError] = useState<string | null>(null)
  const [isJson, setIsJson] = useState(false)

  const [currentSize, setCurrentSize] = useState(0)
  const [importSize, setImportSize] = useState(0)
  const [currentImgData, setCurrentImgData] = useState<string | null>(null)
  const [importImgData, setImportImgData] = useState<string | null>(null)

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

        if (!iContent) throw new Error('Failed to read import file')

        setCurrentSize(Math.round(cContent.length * 0.75))
        setImportSize(Math.round(iContent.length * 0.75))

        setCurrentImgData(`data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${cContent}`)
        setImportImgData(`data:image/${ext === 'png' ? 'png' : 'jpeg'};base64,${iContent}`)
      } else {
        try {
          let cContent = await window.api.readFile(currentPath, 'text')
          let iContent = await window.api.readFile(importPath, 'text')

          if (iContent === null) throw new Error('Failed to read import file')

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
          
          if (iContent) {
            setCurrentSize(cContent.length)
            setImportSize(iContent.length)
          }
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
    importImgData
  }
}
