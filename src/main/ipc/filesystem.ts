import { ipcMain } from 'electron'
import fs from 'fs'
import { join, dirname } from 'path'
import * as fflate from 'fflate'
import { ResourcePack, ResourceLocation } from '@xmcl/resourcepack'

export function setupFilesystemHandlers() {
  ipcMain.handle('fs:read-dir', async (_, path: string) => {
    try {
      const dirents = await fs.promises.readdir(path, { withFileTypes: true })
      return dirents.map(dirent => ({
        name: dirent.name,
        isDirectory: dirent.isDirectory(),
        path: join(path, dirent.name)
      })).sort((a, b) => {
        if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name)
        return a.isDirectory ? -1 : 1
      })
    } catch (error) {
      console.error('Read dir error:', error)
      throw error
    }
  })

  ipcMain.handle('fs:read-dir-recursive', async (_, path: string) => {
    async function scan(dir: string, depth = 0): Promise<any[]> {
      if (depth > 10) return []
      try {
        const dirents = await fs.promises.readdir(dir, { withFileTypes: true })
        const nodes = []
        for (const dirent of dirents) {
          const fullPath = join(dir, dirent.name)
          const isDirectory = dirent.isDirectory()
          let children = undefined
          
          if (isDirectory) {
            children = await scan(fullPath, depth + 1)
          }

          nodes.push({
            name: dirent.name,
            isDirectory,
            path: fullPath,
            children,
            isOpen: false
          })
        }

        return nodes.sort((a, b) => {
          if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name)
          return a.isDirectory ? -1 : 1
        })
      } catch (error) {
        console.error(`Error reading directory ${dir}:`, error)
        return []
      }
    }
    const result = await scan(path)
    return result
  })

  ipcMain.handle('fs:read-file', async (_, path: string, type: 'text' | 'binary') => {
    try {
      if (type === 'binary') {
        const buffer = await fs.promises.readFile(path)
        return buffer.toString('base64')
      }
      return await fs.promises.readFile(path, 'utf-8')
    } catch (error) {
      console.error('Read file error:', error)
      throw error
    }
  })

  ipcMain.handle('fs:write-file', async (_, path: string, content: string | Buffer) => {
    try {
      await fs.promises.writeFile(path, content)
      return true
    } catch (error) {
      console.error('Write file error:', error)
      throw error
    }
  })

  ipcMain.handle('fs:copy-dir', async (_, source: string, destination: string) => {
    try {
      await fs.promises.cp(source, destination, { recursive: true, force: true })
      return true
    } catch (error) {
      console.error('Copy dir error:', error)
      throw error
    }
  })

  ipcMain.handle('fs:copy-file', async (_, source: string, destination: string) => {
    try {
      await fs.promises.mkdir(dirname(destination), { recursive: true })
      await fs.promises.copyFile(source, destination)
      return true
    } catch (error) {
      console.error('Copy file error:', error)
      throw error
    }
  })

  ipcMain.handle('fs:remove', async (_, path: string) => {
    try {
      await fs.promises.rm(path, { recursive: true, force: true })
      return true
    } catch (error) {
      console.error('Remove error:', error)
      throw error
    }
  })

  ipcMain.handle('fs:exists', async (_, path: string) => {
    try {
      await fs.promises.access(path)
      return true
    } catch {
      return false
    }
  })

  ipcMain.handle('fs:get-pack-icon', async (_, path: string) => {
    try {
      const pack = await ResourcePack.open(path)
      const icon = await pack.icon()
      if (icon) {
        return Buffer.from(icon).toString('base64')
      }
      return null
    } catch (error) {
      console.error('Get pack icon error:', error)
      return null
    }
  })

  ipcMain.handle('fs:get-pack-metadata', async (_, path: string) => {
    try {
      const pack = await ResourcePack.open(path)
      const meta = await pack.info()
      return meta
    } catch (error) {
      console.error('Get pack metadata error:', error)
      return null
    }
  })

  ipcMain.handle('fs:list-pack-resources', async (_, path: string) => {
    try {
      const pack = await ResourcePack.open(path)
      const domains = await pack.domains()
      const resources: { path: string; namespace: string }[] = []
      
      for (const ns of domains) {
        await pack.fs.walkFiles('assets/' + ns, (file) => {
          resources.push({
            path: file,
            namespace: ns
          })
        })
      }
      return resources
    } catch (error) {
      console.error('List pack resources error:', error)
      return []
    }
  })

  ipcMain.handle('fs:read-pack-file', async (_, packPath: string, resourcePath: string, type: 'text' | 'binary' = 'text') => {
    try {
      const pack = await ResourcePack.open(packPath)
      const res = await pack.get(ResourceLocation.fromPath(resourcePath))
      if (!res) return null
      
      if (type === 'binary') {
        const content = await res.read()
        return Buffer.from(content).toString('base64')
      }
      const content = await res.read('utf-8')
      return content
    } catch (error) {
      console.error('Read pack file error:', error)
      return null
    }
  })

  ipcMain.handle('fs:read-pack-dir', async (_, packPath: string, relPath: string) => {
    try {
      const pack = await ResourcePack.open(packPath)
      
      // If relPath is empty, we show the root (assets, pack.mcmeta, etc.)
      if (!relPath || relPath === '.') {
        const files = await pack.fs.listFiles('')
        const entries = await Promise.all(files.map(async (name) => {
          const isDir = await pack.fs.isDirectory(name)
          return {
            name,
            isDirectory: isDir,
            path: name
          }
        }))
        return entries.sort((a, b) => {
          if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name)
          return a.isDirectory ? -1 : 1
        })
      }

      const files = await pack.fs.listFiles(relPath)
      const entries = await Promise.all(files.map(async (name) => {
        const fullPath = `${relPath}/${name}`
        const isDir = await pack.fs.isDirectory(fullPath)
        return {
          name,
          isDirectory: isDir,
          path: fullPath
        }
      }))

      return entries.sort((a, b) => {
        if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name)
        return a.isDirectory ? -1 : 1
      })
    } catch (error) {
      console.error('Read pack dir error:', error)
      return []
    }
  })

  ipcMain.handle('fs:extract-pack-file', async (_, packPath: string, resourcePath: string, destination: string) => {
    try {
      const pack = await ResourcePack.open(packPath)
      const res = await pack.get(ResourceLocation.fromPath(resourcePath))
      if (!res) throw new Error(`Resource not found: ${resourcePath}`)
      
      const content = await res.read()
      await fs.promises.mkdir(dirname(destination), { recursive: true })
      await fs.promises.writeFile(destination, Buffer.from(content))
      return true
    } catch (error) {
      console.error('Extract pack file error:', error)
      throw error
    }
  })

  ipcMain.handle('fs:count-files', async (_, path: string) => {
    try {
      const pack = await ResourcePack.open(path)
      let count = 0
      
      // Count all files in the pack filesystem
      await pack.fs.walkFiles('', () => {
        count++
      })
      
      return count
    } catch (error) {
      console.error(`Error counting files in ${path}:`, error)
      return 0
    }
  })
}
