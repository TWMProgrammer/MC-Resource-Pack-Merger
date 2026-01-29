/// <reference types="vite/client" />

interface ElectronAPI {
  selectFolder: () => Promise<string | null>
  selectFile: (extensions?: string[], multi?: boolean) => Promise<string | string[] | null>
  saveFile: (defaultName: string, extensions?: string[]) => Promise<string | null>
  readDir: (path: string) => Promise<{ name: string; isDirectory: boolean; path: string }[]>
  readDirRecursive: (path: string) => Promise<any[]>
  readFile: (path: string, type?: 'text' | 'binary') => Promise<string>
  writeFile: (path: string, content: string | Buffer) => Promise<boolean>
  extractZip: (path: string, targetPath: string) => Promise<{ success: boolean; errors: string[]; method: 'native' | 'powershell' }>
  createZip: (sourcePath: string, targetPath: string) => Promise<boolean>
  copyDir: (source: string, destination: string) => Promise<boolean>
  copyFile: (source: string, destination: string) => Promise<boolean>
  remove: (path: string) => Promise<boolean>
  exists: (path: string) => Promise<boolean>
  getPackIcon: (path: string) => Promise<string | null>
  countFiles: (path: string) => Promise<number>
  getTempDir: () => Promise<string>
  openExternal: (url: string) => Promise<void>
  onZipProgress: (callback: (progress: { path: string, current: number, total: number, file: string }) => void) => () => void
}

interface Window {
  api: ElectronAPI
}
