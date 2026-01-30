import { useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'

export function useAppLogic() {
  const targetPack = useAppStore((state) => state.targetPack)
  const setTargetPack = useAppStore((state) => state.setTargetPack)
  const addToQueue = useAppStore((state) => state.addToQueue)
  const updateSourceStatus = useAppStore((state) => state.updateSourceStatus)
  const setUnzipProgress = useAppStore((state) => state.setUnzipProgress)
  const setUnzippedPath = useAppStore((state) => state.setUnzippedPath)
  const setTargetPackUnzippedPath = useAppStore((state) => state.setTargetPackUnzippedPath)
  const setTargetPackUnzipProgress = useAppStore((state) => state.setTargetPackUnzipProgress)

  useEffect(() => {
    const cleanup = window.api.onZipProgress((progress) => {
      setUnzipProgress(progress.path, progress)
      if (progress.path === targetPack) {
        setTargetPackUnzipProgress(progress)
      }
    })
    return cleanup
  }, [setUnzipProgress, setTargetPackUnzipProgress, targetPack])

  const unzipTarget = async (path: string) => {
    if (!path.toLowerCase().endsWith('.zip')) {
      setTargetPackUnzippedPath(null)
      return
    }

    try {
      setTargetPackUnzippedPath(null)
      const tempDir = await window.api.getTempDir()
      const extractPath = `${tempDir}/rpm_target_${Date.now()}_${Math.random().toString(36).substring(7)}`

      const result = await window.api.extractZip(path, extractPath)

      if (result.success) {
        setTargetPackUnzippedPath(extractPath)
      } else {
        console.error('Failed to unzip target pack:', result.errors)
      }
    } catch (err) {
      console.error('Error unzipping target pack:', err)
    } finally {
      setTargetPackUnzipProgress(null)
    }
  }

  const unzipPack = async (path: string) => {
    if (!path.toLowerCase().endsWith('.zip')) return

    try {
      updateSourceStatus(path, 'unzipping')
      const tempDir = await window.api.getTempDir()
      const extractPath = `${tempDir}/rpm_src_${Date.now()}_${Math.random().toString(36).substring(7)}`

      const result = await window.api.extractZip(path, extractPath)

      if (result.success) {
        setUnzippedPath(path, extractPath)
        updateSourceStatus(path, 'pending')
      } else {
        updateSourceStatus(path, 'error', result.errors.join(', '))
      }
    } catch (err) {
      updateSourceStatus(path, 'error', String(err))
    } finally {
      setUnzipProgress(path, null)
    }
  }

  const handleAddSource = async () => {
    const result = await window.api.selectFile(['zip'], true)
    if (result) {
      const paths = Array.isArray(result) ? result : [result]
      for (const path of paths) {
        const [icon, meta] = await Promise.all([
          window.api.getPackIcon(path),
          window.api.getPackMetadata(path)
        ])
        addToQueue(path, icon, path.split(/[\\/]/).pop(), meta?.description)
        if (path.toLowerCase().endsWith('.zip')) {
          unzipPack(path)
        }
      }
    }
  }

  const handleAddSourceFolder = async () => {
    const result = await window.api.selectFolder()
    if (result) {
      const [icon, meta] = await Promise.all([
        window.api.getPackIcon(result),
        window.api.getPackMetadata(result)
      ])
      addToQueue(result, icon, result.split(/[\\/]/).pop(), meta?.description)
    }
  }

  const handleSelectTarget = async () => {
    const result = await window.api.selectFolder()
    if (result) {
      const [icon, meta] = await Promise.all([
        window.api.getPackIcon(result),
        window.api.getPackMetadata(result)
      ])
      setTargetPack(result, icon, result.split(/[\\/]/).pop(), meta?.description)
      setTargetPackUnzippedPath(null)
    }
  }

  const handleSelectTargetZip = async () => {
    const result = await window.api.selectFile(['zip'])
    if (result && typeof result === 'string') {
      const [icon, meta] = await Promise.all([
        window.api.getPackIcon(result),
        window.api.getPackMetadata(result)
      ])
      setTargetPack(result, icon, result.split(/[\\/]/).pop(), meta?.description)
      unzipTarget(result)
    }
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    const files = Array.from(e.dataTransfer.files)

    for (const file of files) {
      const path = (file as any).path
      const isZip = file.name.toLowerCase().endsWith('.zip')

      // If no target pack is selected, the first folder/zip becomes the target
      if (!targetPack) {
        const [icon, meta] = await Promise.all([
          window.api.getPackIcon(path),
          window.api.getPackMetadata(path)
        ])
        setTargetPack(path, icon, path.split(/[\\/]/).pop(), meta?.description)
        if (isZip) {
          unzipTarget(path)
        }
        continue
      }

      const [icon, meta] = await Promise.all([
        window.api.getPackIcon(path),
        window.api.getPackMetadata(path)
      ])
      addToQueue(path, icon, path.split(/[\\/]/).pop(), meta?.description)
      if (isZip) {
        unzipPack(path)
      }
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
  }

  return {
    handleDrop,
    handleDragOver,
    handleAddSource,
    handleAddSourceFolder,
    handleSelectTarget,
    handleSelectTargetZip,
    unzipPack,
    unzipTarget
  }
}
