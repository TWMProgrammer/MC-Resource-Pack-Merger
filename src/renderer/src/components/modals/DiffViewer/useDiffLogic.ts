import { useMemo } from 'react'
import { getJoinedContent } from './contentMerge'
import { useSyncScroll } from './useSyncScroll'
import { useDiffContent } from './useDiffContent'
import { useDiffActions } from './useDiffActions'

export const useDiffLogic = (
  currentPath: string, 
  importPath: string, 
  onResolve: (action: 'overwrite' | 'skip' | 'merged') => void,
  importRoot?: string,
  relPath?: string
) => {
  const {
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
  } = useDiffContent(currentPath, importPath, importRoot, relPath)

  const {
    leftScrollRef,
    rightScrollRef,
    handleScroll
  } = useSyncScroll()

  const {
    handleChoice,
    handleSubChoice,
    handleMoveSub,
    handleReorderSub,
    handleSave
  } = useDiffActions(
    blocks,
    setBlocks,
    fileType,
    isJson,
    currentPath,
    onResolve
  )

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
