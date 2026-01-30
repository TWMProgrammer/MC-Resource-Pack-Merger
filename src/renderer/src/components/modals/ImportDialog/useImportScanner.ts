import { useCallback } from 'react'
import { ImportItem, ImportStatus } from './types'
import { isDeepEqual, isImageFile } from './utils'
import { ResourceLocation } from '@xmcl/resourcepack'

export const useImportScanner = (setScanProgress: (p: any) => void) => {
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
      const sourcePath = `${sourceRoot}/${entryRelPath}`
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
      let resourceLocation: string | undefined

      if (!entry.isDirectory) {
        try {
          // Attempt to parse resource location
          const loc = ResourceLocation.fromPath(entryRelPath)
          if (loc) {
            resourceLocation = `${loc.domain}:${loc.path}`
          }
        } catch (e) {
          // Not a standard resource path (e.g. pack.mcmeta)
        }
      }

      if (exists) {
        try {
          if (!entry.isDirectory) {
            const targetContent = await window.api.readFile(targetPath, 'binary')
            const sourceContent = await window.api.readFile(sourcePath, 'binary')

            if (targetContent === sourceContent) {
              identical = true
            } else if (entry.name.endsWith('.json') || entry.name.endsWith('.mcmeta')) {
              try {
                const targetText = await window.api.readFile(targetPath, 'text')
                const sourceText = await window.api.readFile(sourcePath, 'text')
                if (sourceText) {
                  const targetJson = JSON.parse(targetText)
                  const sourceJson = JSON.parse(sourceText)
                  if (isDeepEqual(targetJson, sourceJson)) {
                    identical = true
                  }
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
        action: (status === 'conflict' && isImageFile(entry.name)) ? 'none' : (status === 'conflict' ? res : (status === 'identical' ? 'skip' : 'copy')),
        resolved: (status === 'conflict' && isImageFile(entry.name)) ? false : undefined,
        resourceLocation,
        children,
        hasChanges,
        hasConflict
      }

      items.push(item)
    }

    return items
  }, [setScanProgress])

  return { scanDirectory }
}
