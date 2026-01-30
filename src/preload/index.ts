import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  selectFolder: () => ipcRenderer.invoke('dialog:select-folder'),
  selectFile: (extensions?: string[], multi?: boolean) => ipcRenderer.invoke('dialog:select-file', extensions, multi),
  saveFile: (defaultName: string, extensions?: string[]) => ipcRenderer.invoke('dialog:save-file', defaultName, extensions),
  readDir: (path: string) => ipcRenderer.invoke('fs:read-dir', path),
  readDirRecursive: (path: string) => ipcRenderer.invoke('fs:read-dir-recursive', path),
  readFile: (path: string, type: 'text' | 'binary' = 'text') => ipcRenderer.invoke('fs:read-file', path, type),
  writeFile: (path: string, content: string | Buffer) => ipcRenderer.invoke('fs:write-file', path, content),
  extractZip: (path: string, targetPath: string) => ipcRenderer.invoke('zip:extract', path, targetPath),
  createZip: (sourcePath: string, targetPath: string) => ipcRenderer.invoke('zip:create', sourcePath, targetPath),
  copyDir: (source: string, destination: string) => ipcRenderer.invoke('fs:copy-dir', source, destination),
  copyFile: (source: string, destination: string) => ipcRenderer.invoke('fs:copy-file', source, destination),
  remove: (path: string) => ipcRenderer.invoke('fs:remove', path),
  exists: (path: string) => ipcRenderer.invoke('fs:exists', path),
  getPackIcon: (path: string) => ipcRenderer.invoke('fs:get-pack-icon', path),
  getPackMetadata: (path: string) => ipcRenderer.invoke('fs:get-pack-metadata', path),
  listPackResources: (path: string) => ipcRenderer.invoke('fs:list-pack-resources', path),
  readPackFile: (packPath: string, resourcePath: string, type?: 'text' | 'binary') => ipcRenderer.invoke('fs:read-pack-file', packPath, resourcePath, type),
  readPackDir: (packPath: string, relPath: string) => ipcRenderer.invoke('fs:read-pack-dir', packPath, relPath),
  extractPackFile: (packPath: string, resourcePath: string, destination: string) => ipcRenderer.invoke('fs:extract-pack-file', packPath, resourcePath, destination),
  countFiles: (path: string) => ipcRenderer.invoke('fs:count-files', path),
  getTempDir: () => ipcRenderer.invoke('sys:get-temp-dir'),
  openExternal: (url: string) => ipcRenderer.invoke('sys:open-external', url),
  onZipProgress: (callback: (progress: { path: string, current: number, total: number, file: string }) => void) => {
    const listener = (_event: any, value: any) => callback(value)
    ipcRenderer.on('zip:progress', listener)
    return () => ipcRenderer.removeListener('zip:progress', listener)
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
