import fs from 'fs'
import os from 'os'
import { join } from 'path'

export async function cleanTempFolders() {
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
