import { useAppStore } from '../../../store/useAppStore'
import { ImportItem } from './types'

export const useImportActions = (
  importRoot: string | null,
  actualTarget: string | null,
  importSource: string | null,
  targetPack: string | null,
  items: ImportItem[],
  targetTempRoot: string | null,
  tempRoot: string | null,
  setLocalZipProgress: (p: any) => void,
  setActiveModal: (m: any) => void
) => {
  const updateSourceStatus = useAppStore.getState().updateSourceStatus

  const handleImport = async () => {
    if (!importRoot || !actualTarget || !importSource || !targetPack) return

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
        setLocalZipProgress({ current: 0, total: 0, file: 'Updating target ZIP...' })
        await window.api.createZip(targetTempRoot, targetPack)
        setLocalZipProgress(null)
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

  const handleClose = async () => {
    if (tempRoot) await window.api.remove(tempRoot).catch(console.error)
    if (targetTempRoot) await window.api.remove(targetTempRoot).catch(console.error)
    setActiveModal(null)
  }

  return { handleImport, handleClose }
}
