import { ipcMain } from 'electron'
import os from 'os'

export function setupSystemHandlers() {
  ipcMain.handle('sys:get-temp-dir', () => {
    return os.tmpdir()
  })
}
