import { ipcMain, dialog } from 'electron'

export function setupDialogHandlers() {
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
}
