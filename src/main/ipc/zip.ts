import { ipcMain } from 'electron'
import fs from 'fs'
import { join, dirname, relative } from 'path'
import * as fflate from 'fflate'
import { exec } from 'child_process'
import { promisify } from 'util'

const execAsync = promisify(exec)

export function setupZipHandlers() {
  ipcMain.handle('zip:extract', async (event, zipPath: string, targetPath: string) => {
    const errors: string[] = []
    let method: 'native' | 'powershell' = 'native'

    try {
      console.log(`[zip:extract] fflate attempt: ${zipPath} -> ${targetPath}`)
      event.sender.send('zip:progress', { path: zipPath, current: 0, total: 0, file: 'Reading archive...' })
      
      const data = await fs.promises.readFile(zipPath)
      
      event.sender.send('zip:progress', { path: zipPath, current: 0, total: 0, file: 'Decompressing...' })
      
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
            path: zipPath,
            current: i + 1,
            total,
            file: filename
          })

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

      console.log(`[zip:extract] fflate success: ${zipPath}`)
      return { success: true, errors, method: 'native' }
    } catch (error) {
      console.warn('[zip:extract] fflate failed, trying PowerShell fallback...', error)
      method = 'powershell'
      try {
        if (process.platform === 'win32') {
          const normalizedZipPath = zipPath.replace(/\//g, '\\').replace(/'/g, "''")
          const normalizedTargetPath = targetPath.replace(/\//g, '\\').replace(/'/g, "''")
          const command = `powershell -Command "Expand-Archive -LiteralPath '${normalizedZipPath}' -DestinationPath '${normalizedTargetPath}' -Force"`
          
          await execAsync(command)
          console.log(`[zip:extract] PowerShell success: ${zipPath}`)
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
}
