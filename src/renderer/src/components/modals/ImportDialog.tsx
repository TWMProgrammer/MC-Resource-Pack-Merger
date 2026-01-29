import { useEffect, useState, useRef, useMemo } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { X, AlertTriangle, ChevronRight, Package, Search, Check, Info, FileCode, Folder, Zap, Layers, Filter } from 'lucide-react'
import { getFileIcon } from '../../utils/fileIcons'
import { renderMinecraftText } from '../../utils/minecraftColors'
import { DiffViewer } from './DiffViewer'
import { Tree, NodeApi } from 'react-arborist'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { motion, AnimatePresence } from 'framer-motion'

type ImportStatus = 'new' | 'identical' | 'conflict'
type Action = 'copy' | 'skip' | 'overwrite' | 'merged'

interface ImportItem {
  path: string // Relative path
  name: string
  isDirectory: boolean
  status: ImportStatus
  action: Action
  children?: ImportItem[]
  hasChanges?: boolean
  hasConflict?: boolean
  resolved?: boolean
}

const isDeepEqual = (obj1: any, obj2: any): boolean => {
  if (obj1 === obj2) return true
  if (typeof obj1 !== 'object' || obj1 === null || typeof obj2 !== 'object' || obj2 === null) return false
  if (Array.isArray(obj1) !== Array.isArray(obj2)) return false

  const keys1 = Object.keys(obj1)
  const keys2 = Object.keys(obj2)

  if (keys1.length !== keys2.length) return false

  for (const key of keys1) {
    if (!keys2.includes(key) || !isDeepEqual(obj1[key], obj2[key])) return false
  }

  return true
}

export const ImportDialog = () => {
  const { activeModal, importSource, targetPack, sourceQueue, setActiveModal } = useAppStore()
  const currentSource = sourceQueue.find(s => s.path === importSource)
  const [items, setItems] = useState<ImportItem[]>([])
  const [conflicts, setConflicts] = useState<ImportItem[]>([])
  const [analyzing, setAnalyzing] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [zipProgress, setZipProgress] = useState<{ current: number, total: number, file: string } | null>(null)
  const [scanProgress, setScanProgress] = useState<{ current: number, total: number, file: string } | null>(null)
  const [importRoot, setImportRoot] = useState<string | null>(null)
  const [diffTarget, setDiffTarget] = useState<{ current: string, import: string, item: ImportItem } | null>(null)
  const [defaultResolution, setDefaultResolution] = useState<'skip' | 'overwrite'>('skip')
  const [tempRoot, setTempRoot] = useState<string | null>(null)
  const [targetTempRoot, setTargetTempRoot] = useState<string | null>(null)
  const [actualTarget, setActualTarget] = useState<string | null>(null)
  const treeContainerRef = useRef<HTMLDivElement>(null)
  const [treeHeight, setTreeHeight] = useState(600)
  const [initialOpenState, setInitialOpenState] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (!treeContainerRef.current) return
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setTreeHeight(entry.contentRect.height)
      }
    })
    observer.observe(treeContainerRef.current)
    return () => observer.disconnect()
  }, [analyzing])

  useEffect(() => {
    if (activeModal !== 'import' || !importSource || !targetPack) return

    let cleanupProgress: (() => void) | undefined

    const init = async () => {
      setAnalyzing(true)
      setError(null)
      setZipProgress(null)
      setScanProgress(null)
      setTempRoot(null)
      setTargetTempRoot(null)
      setActualTarget(null)
      let sourcePath = importSource
      let targetPath = targetPack

      try {
        // 1. Handle Source ZIP
        if (sourcePath.toLowerCase().endsWith('.zip')) {
          cleanupProgress = window.api.onZipProgress((progress) => {
            setZipProgress(progress)
          })

          const tempDir = await window.api.getTempDir()
          const extractPath = `${tempDir}/rpm_import_src_${Date.now()}`
          const result = await window.api.extractZip(sourcePath, extractPath)

          if (cleanupProgress) cleanupProgress()
          setZipProgress(null)

          if (!result.success) {
            throw new Error(`Failed to extract Source ZIP: ${result.errors.join(', ')}`)
          }
          sourcePath = extractPath
          setTempRoot(extractPath)
        }

        // 2. Handle Target ZIP
        if (targetPath.toLowerCase().endsWith('.zip')) {
          const tempDir = await window.api.getTempDir()
          const extractPath = `${tempDir}/rpm_import_target_${Date.now()}`

          setZipProgress({ current: 0, total: 0, file: 'Extracting target ZIP...' })
          const result = await window.api.extractZip(targetPath, extractPath)
          setZipProgress(null)

          if (!result.success) {
            throw new Error(`Failed to extract Target ZIP: ${result.errors.join(', ')}`)
          }
          targetPath = extractPath
          setTargetTempRoot(extractPath)
        }
        setActualTarget(targetPath)

        setImportRoot(sourcePath)

        let adjustedRoot = sourcePath
        const hasMeta = await window.api.exists(`${sourcePath}/pack.mcmeta`)

        if (!hasMeta) {
          const entries = await window.api.readDir(sourcePath)
          if (entries.length === 1 && entries[0].isDirectory) {
            const nestedPath = `${sourcePath}/${entries[0].name}`
            if (await window.api.exists(`${nestedPath}/pack.mcmeta`)) {
              adjustedRoot = nestedPath
              setImportRoot(adjustedRoot)
            }
          }
        }

        setScanProgress({ current: 0, total: 0, file: 'Counting files...' })
        const totalFiles = await window.api.countFiles(adjustedRoot)
        setScanProgress({ current: 0, total: totalFiles, file: 'Starting analysis...' })

        const scannedItems = await scanDirectory(adjustedRoot, targetPath, '', { current: 0, total: totalFiles })
        setScanProgress(null)
        setItems(scannedItems)

        const state: Record<string, boolean> = {}
        const collect = (nodes: ImportItem[]) => {
          nodes.forEach(node => {
            if (node.isDirectory) {
              const hasSubfolders = node.children?.some(c => c.isDirectory) ?? false
              state[node.path] = !!node.hasChanges && (hasSubfolders || !!node.hasConflict)
              if (node.children) collect(node.children)
            }
          })
        }
        collect(scannedItems)
        setInitialOpenState(state)

        updateConflicts(scannedItems)
        setAnalyzing(false)
      } catch (err) {
        setError(err instanceof Error ? err.message : String(err))
        setAnalyzing(false)
      }
    }

    init()

    return () => {
      if (cleanupProgress) cleanupProgress()
    }
  }, [activeModal, importSource, targetPack])

  const updateConflicts = (currentItems: ImportItem[]) => {
    const conflictList: ImportItem[] = []
    const collectConflicts = (nodes: ImportItem[]) => {
      nodes.forEach(node => {
        if (node.status === 'conflict' && !node.isDirectory && !node.resolved && node.action !== 'merged') {
          conflictList.push(node)
        }
        if (node.children) collectConflicts(node.children)
      })
    }
    collectConflicts(currentItems)
    setConflicts(conflictList)
  }

  const scanDirectory = async (
    sourceRoot: string,
    targetRoot: string,
    relPath: string,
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

      if (exists) {
        try {
          if (!entry.isDirectory) {
            const sourceFilePath = `${sourceRoot}/${entryRelPath}`
            const targetContent = await window.api.readFile(targetPath, 'binary')
            const sourceContent = await window.api.readFile(sourceFilePath, 'binary')

            if (targetContent === sourceContent) {
              identical = true
            } else if (entry.name.endsWith('.json') || entry.name.endsWith('.mcmeta')) {
              try {
                const targetText = await window.api.readFile(targetPath, 'text')
                const sourceText = await window.api.readFile(sourceFilePath, 'text')
                const targetJson = JSON.parse(targetText)
                const sourceJson = JSON.parse(sourceText)
                if (isDeepEqual(targetJson, sourceJson)) {
                  identical = true
                }
              } catch (e) { }
            }
          }
        } catch (e) { }
        status = identical ? 'identical' : 'conflict'
      }

      const children = entry.isDirectory
        ? await scanDirectory(sourceRoot, targetRoot, entryRelPath, progress)
        : undefined

      let hasChanges = false
      let hasConflict = false

      if (entry.isDirectory) {
        hasChanges = status === 'new' || (children?.some(c => c.hasChanges) ?? false)
        hasConflict = children?.some(c => c.status === 'conflict' || c.hasConflict) ?? false
        if (status === 'conflict' && !hasChanges) {
          status = 'identical'
        }
      } else {
        hasChanges = status !== 'identical'
        hasConflict = status === 'conflict'
      }

      const item: ImportItem = {
        path: entryRelPath,
        name: entry.name,
        isDirectory: entry.isDirectory,
        status,
        action: status === 'conflict' ? defaultResolution : (status === 'identical' ? 'skip' : 'copy'),
        children,
        hasChanges,
        hasConflict
      }

      items.push(item)
    }

    return items
  }

  const handleImport = async () => {
    if (!importRoot || !actualTarget || !importSource || !targetPack) return

    const updateSourceStatus = useAppStore.getState().updateSourceStatus
    updateSourceStatus(importSource, 'merging')

    const processItem = async (item: ImportItem) => {
      const sourcePath = `${importRoot}/${item.path}`
      const targetPath = `${actualTarget}/${item.path}`

      if (item.action === 'skip' || item.action === 'merged') return

      if (item.isDirectory) {
        if (item.status === 'new') {
          await window.api.copyDir(sourcePath, targetPath)
          return
        }
      } else {
        if (item.action === 'overwrite' || item.action === 'copy') {
          await window.api.copyFile(sourcePath, targetPath)
        }
      }

      if (item.children) {
        for (const child of item.children) {
          await processItem(child)
        }
      }
    }

    try {
      for (const item of items) {
        await processItem(item)
      }

      // If the target was a ZIP, we need to re-zip it
      if (targetTempRoot) {
        setZipProgress({ current: 0, total: 0, file: 'Updating target ZIP...' })
        await window.api.createZip(targetTempRoot, targetPack)
        setZipProgress(null)
      }

      updateSourceStatus(importSource, 'completed')
      if (tempRoot) await window.api.remove(tempRoot)
      if (targetTempRoot) await window.api.remove(targetTempRoot)
      setActiveModal(null)
    } catch (e) {
      updateSourceStatus(importSource, 'error', String(e))
      alert('Error during import: ' + e)
    }
  }

  const handleOpenDiff = (item: ImportItem) => {
    if (!importRoot || !actualTarget) return
    setDiffTarget({
      current: `${actualTarget}/${item.path}`,
      import: `${importRoot}/${item.path}`,
      item
    })
  }

  const handleDiffResolve = (action: 'overwrite' | 'skip' | 'merged') => {
    if (!diffTarget) return
    const updateTree = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        if (node.path === diffTarget.item.path) {
          return { ...node, action, resolved: true }
        }
        if (node.children) {
          return { ...node, children: updateTree(node.children) }
        }
        return node
      })
    }
    const newItems = updateTree(items)
    setItems(newItems)
    updateConflicts(newItems)
    setDiffTarget(null)
  }

  const changeAction = (itemPath: string, action: Action) => {
    const updateTree = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        if (node.path === itemPath) {
          return { ...node, action, resolved: node.status === 'conflict' ? true : node.resolved }
        }
        if (node.children) {
          return { ...node, children: updateTree(node.children) }
        }
        return node
      })
    }
    const newItems = updateTree(items)
    setItems(newItems)
    updateConflicts(newItems)
  }

  const updateDefaultResolution = (res: 'skip' | 'overwrite') => {
    setDefaultResolution(res)
    const updateTree = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        if (node.status === 'conflict') {
          return { ...node, action: res }
        }
        if (node.children) {
          return { ...node, children: updateTree(node.children) }
        }
        return node
      })
    }
    const newItems = updateTree(items)
    setItems(newItems)
    updateConflicts(newItems)
  }

  const ImportNode = ({ node, style, dragHandle }: { node: NodeApi<ImportItem>, style: React.CSSProperties, dragHandle?: any }) => {
    const item = node.data
    const isConflict = item.status === 'conflict'
    const isNew = item.status === 'new'
    const isIdentical = item.status === 'identical'

    return (
      <div
        style={style}
        ref={dragHandle}
        className={cn(
          "flex items-center py-2 px-4 group select-none transition-all duration-200 rounded-xl mx-2 my-0.5",
          node.isSelected ? "bg-accent/10 shadow-inner" : "hover:bg-white/5"
        )}
      >
        <div
          className="mr-2 w-6 h-6 flex items-center justify-center cursor-pointer hover:bg-white/10 rounded-lg transition-colors"
          onClick={(e) => {
            e.stopPropagation()
            node.toggle()
          }}
        >
          {item.isDirectory && (
            <motion.div
              animate={{ rotate: node.isOpen ? 90 : 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
            >
              <ChevronRight size={16} className="text-text-primary/40" />
            </motion.div>
          )}
        </div>

        <div className="mr-3 flex-shrink-0">
          {getFileIcon(item.name, item.isDirectory, false, cn(
            "w-5 h-5 transition-all duration-300",
            isNew && "text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,0.3)]",
            isConflict && "text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.3)]",
            isIdentical && "text-text-primary/20"
          ))}
        </div>

        <div className="flex flex-col flex-1 min-w-0 mr-4">
          <span className={cn(
            "truncate text-sm font-bold tracking-tight transition-colors",
            isNew && "text-green-400/90",
            isConflict && "text-yellow-400/90",
            isIdentical && "text-text-primary/40"
          )}>
            {renderMinecraftText(item.name)}
          </span>
        </div>

        <div className="flex items-center gap-2 transition-all duration-200">
          {isConflict && !item.isDirectory && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleOpenDiff(item)}
              className={cn(
                "h-8 px-4 text-[10px] font-black rounded-xl transition-all active:scale-95 shadow-lg uppercase tracking-widest border",
                item.resolved
                  ? "bg-green-500/10 text-green-500 hover:bg-green-500/20 hover:text-green-400 border-green-500/20 shadow-green-500/5"
                  : "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 hover:text-yellow-400 border-yellow-500/20 shadow-yellow-500/5"
              )}
            >
              {item.resolved ? 'Resolved' : 'Resolve'}
            </Button>
          )}

          <div className="flex items-center bg-white/5 rounded-xl p-1 gap-1 border border-white/5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => changeAction(item.path, 'skip')}
              className={cn(
                "h-7 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95",
                item.action === 'skip' ? "bg-white/10 text-white shadow-sm" : "text-white/40 hover:text-white/60 hover:bg-white/5"
              )}
            >
              Skip
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => changeAction(item.path, 'copy')}
              className={cn(
                "h-7 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95",
                item.action === 'copy' ? "bg-green-500/20 text-green-400 shadow-sm" : "text-white/40 hover:text-white/60 hover:bg-white/5"
              )}
            >
              Copy
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => changeAction(item.path, 'overwrite')}
              className={cn(
                "h-7 px-3 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95",
                item.action === 'overwrite' ? "bg-yellow-500/20 text-yellow-400 shadow-sm" : "text-white/40 hover:text-white/60 hover:bg-white/5"
              )}
            >
              Overwrite
            </Button>
            {item.action === 'merged' && (
              <div className="h-7 px-3 flex items-center text-[9px] font-black uppercase tracking-widest rounded-lg bg-blue-500/20 text-blue-400 shadow-sm">
                Merged
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  const handleClose = async () => {
    if (importSource) {
      const source = useAppStore.getState().sourceQueue.find(s => s.path === importSource)
      if (source && source.status === 'analyzing') {
        useAppStore.getState().updateSourceStatus(importSource, 'pending')
      }
    }
    if (tempRoot) await window.api.remove(tempRoot)
    if (targetTempRoot) await window.api.remove(targetTempRoot)
    setActiveModal(null)
  }

  return (
    <Dialog open={activeModal === 'import'} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent hideClose className="max-w-[96vw] w-[96vw] h-[94vh] flex flex-col p-0 gap-0 bg-[#0a0a0a] border-white/5 overflow-hidden shadow-2xl">
        {/* HEADER */}
        <div className="relative flex-shrink-0 overflow-hidden p-6 border-b border-white/5 bg-gradient-to-r from-bg-dark to-bg-darker">
          <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
            <Package size={120} />
          </div>

          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center text-accent shadow-inner border border-accent/20 overflow-hidden">
                {currentSource?.icon ? (
                  <img src={`data:image/png;base64,${currentSource.icon}`} alt="Pack Icon" className="w-full h-full object-cover" />
                ) : (
                  <Package size={24} />
                )}
              </div>
              <div>
                <h2 className="text-xl font-bold text-text-primary tracking-tight">Import Resource Pack</h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <Badge variant="outline" className="bg-white/5 border-white/10 text-[10px] py-0 px-2 font-normal text-text-primary/40">
                    Source: {importSource?.split(/[\\\/]/).pop()}
                  </Badge>
                  <ChevronRight size={10} className="text-text-primary/20" />
                  <Badge variant="outline" className="bg-white/5 border-white/10 text-[10px] py-0 px-2 font-normal text-text-primary/40">
                    Target: {targetPack?.split(/[\\\/]/).pop()}
                  </Badge>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex flex-col items-end mr-4">
                <span className="text-[10px] text-text-primary/30 uppercase font-bold tracking-widest mb-1">Status</span>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />
                    <span className="text-[10px] text-text-primary/60 font-medium">New</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.5)]" />
                    <span className="text-[10px] text-text-primary/60 font-medium">Conflict</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-white/20" />
                    <span className="text-[10px] text-text-primary/60 font-medium">Identical</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-hidden flex">
          <AnimatePresence mode="wait">
            {analyzing ? (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex-1 flex items-center justify-center flex-col p-12 bg-[#0a0a0a]"
              >
                {error ? (
                  <div className="flex flex-col items-center text-center max-w-md bg-destructive/5 p-8 rounded-3xl border border-destructive/20 shadow-2xl">
                    <div className="w-20 h-20 rounded-2xl bg-destructive/10 flex items-center justify-center text-destructive mb-6 shadow-inner">
                      <AlertTriangle size={40} />
                    </div>
                    <h3 className="text-2xl font-bold text-text-primary mb-3">Analysis Failed</h3>
                    <p className="text-sm text-text-primary/60 mb-8 leading-relaxed">{error}</p>
                    <Button
                      variant="outline"
                      onClick={() => setActiveModal(null)}
                      className="rounded-xl px-8 py-6 border-white/10 hover:bg-white/5 text-base font-bold"
                    >
                      Close Dialog
                    </Button>
                  </div>
                ) : (
                  <div className="w-full max-w-4xl space-y-12">
                    <div className="flex flex-col items-center gap-8">
                      <div className="relative">
                        {/* Animated background glows */}
                        <div className="absolute -inset-8 bg-accent/20 blur-[60px] rounded-full animate-pulse" />
                        <div className="absolute -inset-4 bg-accent/10 blur-[30px] rounded-full" />

                        <div className="relative w-24 h-24 rounded-2xl bg-bg-dark flex items-center justify-center border border-white/10 shadow-2xl overflow-hidden">
                          <motion.div
                            animate={{
                              y: [0, -10, 0],
                              rotate: [0, 5, -5, 0]
                            }}
                            className="w-full h-full flex items-center justify-center"
                            transition={{
                              duration: 4,
                              repeat: Infinity,
                              ease: "easeInOut"
                            }}
                          >
                            {currentSource?.icon ? (
                              <img src={`data:image/png;base64,${currentSource.icon}`} alt="Pack Icon" className="w-full h-full object-cover" />
                            ) : (
                              <Package size={40} className="text-accent" />
                            )}
                          </motion.div>

                          {/* Progress ring */}
                          <svg className="absolute inset-0 w-full h-full -rotate-90">
                            <circle
                              cx="48"
                              cy="48"
                              r="45"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              className="text-white/5"
                            />
                            <motion.circle
                              cx="48"
                              cy="48"
                              r="45"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeDasharray="283"
                              animate={{
                                strokeDashoffset: 283 - (283 * (
                                  zipProgress
                                    ? (zipProgress.total > 0 ? (zipProgress.current / zipProgress.total) : 0)
                                    : (scanProgress && scanProgress.total > 0 ? (scanProgress.current / scanProgress.total) : 0)
                                ))
                              }}
                              className="text-accent"
                            />
                          </svg>
                        </div>
                      </div>

                      <div className="text-center space-y-2">
                        <h3 className="text-2xl font-bold text-text-primary tracking-tight">
                          {zipProgress ? "Extracting Resources..." : "Analyzing Structure..."}
                        </h3>
                        <p className="text-sm text-text-primary/40 font-mono italic truncate max-w-md mx-auto">
                          {zipProgress?.file || scanProgress?.file || "Preparing engine..."}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="h-2 bg-white/5 rounded-full overflow-hidden border border-white/5">
                        <motion.div
                          className="h-full bg-gradient-to-r from-accent/50 to-accent shadow-[0_0_15px_rgba(var(--accent-rgb),0.5)]"
                          initial={{ width: 0 }}
                          animate={{
                            width: `${zipProgress
                              ? (zipProgress.total > 0 ? (zipProgress.current / zipProgress.total) * 100 : 0)
                              : (scanProgress && scanProgress.total > 0 ? (scanProgress.current / scanProgress.total) * 100 : 0)
                              }%`
                          }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-text-primary/30 uppercase font-bold tracking-widest">
                        <div className="flex items-center gap-2">
                          <Layers size={12} />
                          <span>
                            {zipProgress
                              ? `${zipProgress.current} / ${zipProgress.total} items`
                              : (scanProgress ? `${scanProgress.current} / ${scanProgress.total} items` : "Scanning...")
                            }
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Zap size={12} className="text-accent" />
                          <span className="text-text-primary/60">
                            {zipProgress
                              ? Math.round((zipProgress.current / zipProgress.total) * 100) || 0
                              : (scanProgress ? Math.round((scanProgress.current / scanProgress.total) * 100) || 0 : 0)
                            }% Complete
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex overflow-hidden"
              >
                {/* LEFT: TREE */}
                <div className="flex-1 border-r border-white/5 flex flex-col bg-[#0d0d0d]">
                  <div className="p-3 bg-white/[0.02] border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Folder size={14} className="text-text-primary/40" />
                      <span className="text-[11px] font-bold text-text-primary/60 uppercase tracking-widest">Package Structure</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="h-5 text-[9px] bg-white/5 border-white/10 text-text-primary/40 font-medium">
                        {items.length} Root Entries
                      </Badge>
                    </div>
                  </div>
                  <div ref={treeContainerRef} className="flex-1 overflow-hidden pt-2">
                    <Tree
                      data={items}
                      idAccessor={(node: any) => node.path}
                      disableEdit
                      disableDrag
                      disableDrop
                      initialOpenState={initialOpenState}
                      width="100%"
                      height={treeHeight}
                      indent={24}
                      rowHeight={42}
                    >
                      {ImportNode}
                    </Tree>
                  </div>
                </div>

                {/* RIGHT: CONFLICTS */}
                <div className="w-[480px] min-w-0 flex-shrink-0 flex flex-col bg-[#080808] border-l border-white/5 shadow-2xl overflow-hidden">
                  <div className="p-3 bg-white/[0.02] border-b border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={14} className="text-yellow-500/70" />
                      <span className="text-[11px] font-bold text-text-primary/60 uppercase tracking-widest">Pending Resolutions</span>
                    </div>
                    <Badge className="bg-yellow-500/10 text-yellow-500 border border-yellow-500/20 h-5 text-[10px] px-2 font-bold">
                      {conflicts.length}
                    </Badge>
                  </div>

                  <ScrollArea className="flex-1">
                    <div className="p-4 space-y-3 pb-20">
                      {conflicts.map((c, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.01 }}
                          onClick={() => handleOpenDiff(c)}
                          className="flex items-start gap-4 p-4 bg-white/[0.03] hover:bg-white/[0.06] rounded-2xl cursor-pointer border border-white/5 hover:border-white/10 group transition-all duration-300 relative overflow-hidden shadow-lg w-full min-w-0"
                        >
                          <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

                          <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-text-primary/40 group-hover:text-yellow-500/70 transition-colors border border-white/5 shadow-inner flex-shrink-0 mt-0.5">
                            {getFileIcon(c.name, c.isDirectory, false, "w-6 h-6")}
                          </div>

                          <div className="flex-1 min-w-0 relative z-10 flex flex-col overflow-hidden">
                            <div className="text-[13px] font-bold text-text-primary/80 group-hover:text-text-primary transition-colors truncate w-full">
                              {renderMinecraftText(c.name)}
                            </div>
                            <div className="w-full min-w-0 mt-0.5">
                              <div
                                className="text-[10px] text-text-primary/30 font-medium group-hover:text-text-primary/50 transition-colors break-all whitespace-normal"
                                title={c.path}
                              >
                                {c.path}
                              </div>
                            </div>
                          </div>

                          <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5 group-hover:bg-yellow-500/20 transition-all duration-300 flex-shrink-0 mt-2">
                            <ChevronRight size={16} className="text-text-primary/20 group-hover:text-yellow-500 group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </motion.div>
                      ))}

                      {conflicts.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-20 text-center px-8">
                          <div className="w-16 h-16 rounded-3xl bg-green-500/5 flex items-center justify-center text-green-500/20 mb-4 border border-green-500/10">
                            <Check size={32} />
                          </div>
                          <h4 className="text-sm font-bold text-text-primary/60 mb-1">No Conflicts Found</h4>
                          <p className="text-[11px] text-text-primary/30 leading-relaxed">
                            Everything is ready for a clean import. No manual resolution required.
                          </p>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* FOOTER */}
        {!analyzing && (
          <div className="p-6 border-t border-white/5 bg-[#0d0d0d] flex-shrink-0 flex items-center justify-between relative z-20 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
            <div className="flex items-center gap-12">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Filter size={12} className="text-text-primary/40" />
                  <span className="text-[10px] text-text-primary/30 uppercase font-black tracking-[0.2em]">Global Resolution</span>
                </div>
                <RadioGroup
                  value={defaultResolution}
                  onValueChange={(v: string) => updateDefaultResolution(v as any)}
                  className="flex items-center gap-6"
                >
                  <div className="flex items-center gap-3 group cursor-pointer">
                    <RadioGroupItem value="skip" id="res-skip" className="border-white/20 text-accent" />
                    <Label htmlFor="res-skip" className="text-xs font-bold text-text-primary/50 group-hover:text-text-primary/80 transition-colors cursor-pointer">
                      Skip Existing
                    </Label>
                  </div>
                  <div className="flex items-center gap-3 group cursor-pointer">
                    <RadioGroupItem value="overwrite" id="res-overwrite" className="border-white/20 text-accent" />
                    <Label htmlFor="res-overwrite" className="text-xs font-bold text-text-primary/50 group-hover:text-text-primary/80 transition-colors cursor-pointer">
                      Overwrite All
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                onClick={handleClose}
                className="rounded-xl px-6 h-12 text-sm font-bold text-text-primary/40 hover:text-text-primary hover:bg-white/5"
              >
                Cancel
              </Button>
              <Button
                onClick={handleImport}
                disabled={analyzing}
                className="bg-accent hover:bg-green-600 hover:text-white text-black font-black text-sm px-8 h-12 rounded-xl shadow-[0_0_20px_rgba(var(--accent-rgb),0.3)] transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center gap-2"
              >
                <Zap size={16} fill="currentColor" />
                IMPORT PACKAGE
              </Button>
            </div>
          </div>
        )}

        {diffTarget && (
          <DiffViewer
            currentPath={diffTarget.current}
            importPath={diffTarget.import}
            onClose={() => setDiffTarget(null)}
            onResolve={handleDiffResolve}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
