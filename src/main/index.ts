import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'
import fs from 'fs'
import * as fflate from 'fflate'
import os from 'os'
import { join, dirname, relative } from 'path'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#1e1e1e',
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#1e1e1e',
      symbolColor: '#cccccc',
      height: 30
    },
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

// IPC Handlers
function setupHandlers() {
  ipcMain.handle('dialog:select-folder', async () => {
    const result = await dialog.showOpenDialog({
      properties: ['openDirectory']
    })
    return result.canceled ? null : result.filePaths[0]
  })

  ipcMain.handle('dialog:select-file', async (_, extensions: string[] = [], multi = false) => {
    const filters = extensions.length ? [{ name: 'Files', extensions }] : []
    const properties: ('openFile' | 'multiSelections')[] = ['openFile']
    if (multi) properties.push('multiSelections')
    
    const result = await dialog.showOpenDialog({
      properties,
      filters
    })
    if (result.canceled) return null
    return multi ? result.filePaths : result.filePaths[0]
  })

  ipcMain.handle('dialog:save-file', async (_, defaultName: string, extensions: string[] = []) => {
    const filters = extensions.length ? [{ name: 'Files', extensions }] : []
    const result = await dialog.showSaveDialog({
      defaultPath: defaultName,
      filters
    })
    return result.canceled ? null : result.filePath
  })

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
    console.log(`Recursive scan of ${path} returned ${result.length} items at root`)
    return result
  })

  ipcMain.handle('fs:read-file', async (_, path: string, type: 'text' | 'binary') => {
    try {
      if (type === 'binary') {
        const buffer = await fs.promises.readFile(path)
        return buffer.toString('base64') // Send as base64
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

  ipcMain.handle('zip:extract', async (event, zipPath: string, targetPath: string) => {
    const errors: string[] = []
    let method: 'native' | 'powershell' = 'native'

    try {
      console.log(`[zip:extract] fflate attempt: ${zipPath} -> ${targetPath}`)
      event.sender.send('zip:progress', { current: 0, total: 0, file: 'Reading archive...' })
      
      const data = await fs.promises.readFile(zipPath)
      
      event.sender.send('zip:progress', { current: 0, total: 0, file: 'Decompressing...' })
      
      // Use unzipSync for simplicity as fflate is very fast. 
      // For extremely large zips, we might want to use the streaming API.
      const unzipped = fflate.unzipSync(new Uint8Array(data))
      const filenames = Object.keys(unzipped)
      const total = filenames.length
      
      if (!fs.existsSync(targetPath)) {
        await fs.promises.mkdir(targetPath, { recursive: true })
      }

      for (let i = 0; i < filenames.length; i++) {
        const filename = filenames[i]
        const content = unzipped[filename]
        const fullPath = join(targetPath, filename)

        try {
          event.sender.send('zip:progress', {
            current: i + 1,
            total,
            file: filename
          })

          // Skip directory entries (they usually end with / and have 0 length)
          if (filename.endsWith('/') || filename.endsWith('\\')) {
            await fs.promises.mkdir(fullPath, { recursive: true })
            continue
          }

          const dir = dirname(fullPath)
          if (!fs.existsSync(dir)) {
            await fs.promises.mkdir(dir, { recursive: true })
          }

          await fs.promises.writeFile(fullPath, content)
        } catch (err) {
          const errMsg = (err as any).message || String(err)
          console.warn(`[zip:extract] fflate failed for ${filename}:`, errMsg)
          errors.push(`${filename}: ${errMsg}`)
        }
      }

      console.log(`[zip:extract] fflate extraction finished. Errors: ${errors.length}/${total}`)
      return { success: true, errors, method: 'native' }
    } catch (error) {
      console.warn('[zip:extract] fflate failed, trying PowerShell fallback...', error)
      method = 'powershell'
      try {
        if (process.platform === 'win32') {
          const normalizedZipPath = zipPath.replace(/\//g, '\\').replace(/'/g, "''")
          const normalizedTargetPath = targetPath.replace(/\//g, '\\').replace(/'/g, "''")
          const command = `powershell -Command "Expand-Archive -LiteralPath '${normalizedZipPath}' -DestinationPath '${normalizedTargetPath}' -Force"`
          
          console.log(`[zip:extract] PS Command: ${command}`)
          await execAsync(command)
          console.log('[zip:extract] PowerShell extraction successful')
          return { success: true, errors: [], method: 'powershell' }
        }
        throw error
      } catch (psError) {
        console.error('[zip:extract] PowerShell extraction failed:', psError)
        return { success: false, errors: [(psError as any).message || String(psError)], method: 'powershell' }
      }
    }
  })

  ipcMain.handle('zip:create', async (_, sourcePath: string, targetPath: string) => {
    try {
      const zipData: Record<string, Uint8Array> = {}
      
      async function addFolder(dir: string) {
        const entries = await fs.promises.readdir(dir, { withFileTypes: true })
        for (const entry of entries) {
          const fullPath = join(dir, entry.name)
          const relPath = relative(sourcePath, fullPath).replace(/\\/g, '/')
          
          if (entry.isDirectory()) {
            await addFolder(fullPath)
          } else {
            const content = await fs.promises.readFile(fullPath)
            zipData[relPath] = new Uint8Array(content)
          }
        }
      }

      await addFolder(sourcePath)
      const zipped = fflate.zipSync(zipData)
      await fs.promises.writeFile(targetPath, zipped)
      return true
    } catch (error) {
      console.error('Zip create error:', error)
      throw error
    }
  })

  ipcMain.handle('sys:get-temp-dir', () => {
    return os.tmpdir()
  })
}

async function cleanTempFolders() {
  const tempDir = os.tmpdir()
  try {
    const entries = await fs.promises.readdir(tempDir, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.isDirectory() && entry.name.startsWith('rpm_')) {
        const fullPath = join(tempDir, entry.name)
        try {
          await fs.promises.rm(fullPath, { recursive: true, force: true })
          console.log(`[cleanup] Removed temp folder: ${fullPath}`)
        } catch (err) {
          console.warn(`[cleanup] Failed to remove ${fullPath}:`, err)
        }
      }
    }
  } catch (err) {
    console.error('[cleanup] Error reading temp directory:', err)
  }
}

app.whenReady().then(() => {
  // Clean up temp folders from previous sessions
  cleanTempFolders()

  // Set app user model id for windows
  electronApp.setAppUserModelId('com.electron')

  // Default open or close DevTools by F12 in development
  // and ignore CommandOrControl + R in production.
  // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  setupHandlers()
  createWindow()

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
