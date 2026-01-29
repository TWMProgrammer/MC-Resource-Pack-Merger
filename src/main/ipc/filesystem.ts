import { ipcMain } from 'electron'
import fs from 'fs'
import { join, dirname } from 'path'
import * as fflate from 'fflate'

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
      if (path.toLowerCase().endsWith('.zip')) {
        const data = await fs.promises.readFile(path)
        const unzipped = fflate.unzipSync(new Uint8Array(data), {
          filter: (file) => file.name === 'pack.png' || file.name === './pack.png'
        })
        
        const iconKey = Object.keys(unzipped).find(k => k.endsWith('pack.png'))
        if (iconKey && unzipped[iconKey]) {
          return Buffer.from(unzipped[iconKey]).toString('base64')
        }
      } else {
        const iconPath = join(path, 'pack.png')
        if (fs.existsSync(iconPath)) {
          const buffer = await fs.promises.readFile(iconPath)
          return buffer.toString('base64')
        }
      }
      return null
    } catch (error) {
      console.error('Get pack icon error:', error)
      return null
    }
  })

  ipcMain.handle('fs:count-files', async (_, path: string) => {
    let count = 0
    async function scan(dir: string) {
      try {
        const dirents = await fs.promises.readdir(dir, { withFileTypes: true })
        for (const dirent of dirents) {
          if (dirent.isDirectory()) {
            await scan(join(dir, dirent.name))
          } else {
            count++
          }
        }
      } catch (error) {
        console.error(`Error counting files in ${dir}:`, error)
      }
    }
    await scan(path)
    return count
  })
}
