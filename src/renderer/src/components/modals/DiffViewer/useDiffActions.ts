import { Dispatch, SetStateAction } from 'react'
import { MergeBlock, SubConflict, FileType } from './types'
import { getJoinedContent } from './contentMerge'

export const useDiffActions = (
  blocks: MergeBlock[],
  setBlocks: Dispatch<SetStateAction<MergeBlock[]>>,
  fileType: FileType,
  isJson: boolean,
  currentPath: string,
  onResolve: (action: 'overwrite' | 'skip' | 'merged') => void
) => {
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

  return {
    handleChoice,
    handleSubChoice,
    handleMoveSub,
    handleReorderSub,
    handleSave
  }
}
