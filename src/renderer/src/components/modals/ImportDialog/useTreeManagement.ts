import { useCallback } from 'react'
import { ImportItem, Action } from './types'
import { isImageFile } from './utils'

export const useTreeManagement = (
  setItems: React.Dispatch<React.SetStateAction<ImportItem[]>>,
  updateStats: (items: ImportItem[]) => void,
  setDefaultResolution: (res: 'skip' | 'overwrite') => void
) => {
  const refreshTreeStatus = useCallback((nodes: ImportItem[]): ImportItem[] => {
    return nodes.map(node => {
      if (!node.isDirectory || !node.children) return node

      const updatedChildren = refreshTreeStatus(node.children)

      // A folder is "conflict" (yellow) if ANY child is an unresolved conflict
      const hasUnresolvedConflict = updatedChildren.some(c =>
        (c.status === 'conflict' && !c.resolved)
      )

      // A folder is "new" (green) if it has changes and no unresolved conflicts
      const hasChanges = node.status === 'new' || updatedChildren.some(c =>
        c.status === 'new' || c.hasChanges
      )

      // Cascade action UP: if all children have the same action, folder gets that action
      const firstAction = updatedChildren[0]?.action
      const allSameAction = updatedChildren.every(c => c.action === firstAction)
      const action = allSameAction ? firstAction : (hasUnresolvedConflict ? 'skip' : 'copy')

      return {
        ...node,
        status: hasUnresolvedConflict ? 'conflict' : (hasChanges ? 'new' : 'identical'),
        action,
        children: updatedChildren,
        hasChanges,
        hasConflict: hasUnresolvedConflict
      }
    })
  }, [])

  const changeAction = useCallback((id: string, action: Action) => {
    const update = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        if (node.id === id) {
          const updateChildren = (children?: ImportItem[]): ImportItem[] | undefined => {
            return children?.map(c => ({
              ...c,
              action,
              children: updateChildren(c.children)
            }))
          }
          return {
            ...node,
            action,
            resolved: isImageFile(node.name) ? true : action !== 'skip',
            children: updateChildren(node.children)
          }
        }
        if (node.children) {
          return { ...node, children: update(node.children) }
        }
        return node
      })
    }

    setItems(prev => {
      const updated = update(prev)
      const refreshed = refreshTreeStatus(updated)
      updateStats(refreshed)
      return refreshed
    })
  }, [refreshTreeStatus, updateStats, setItems])

  const handleDiffResolve = useCallback((id: string, action: 'overwrite' | 'skip' | 'merged') => {
    const update = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        if (node.id === id) {
          return { ...node, action, resolved: true }
        }
        if (node.children) {
          return { ...node, children: update(node.children) }
        }
        return node
      })
    }

    setItems(prev => {
      const updated = update(prev)
      const refreshed = refreshTreeStatus(updated)
      updateStats(refreshed)
      return refreshed
    })
  }, [refreshTreeStatus, updateStats, setItems])

  const updateDefaultResolution = useCallback((res: 'skip' | 'overwrite') => {
    setDefaultResolution(res)
    const update = (nodes: ImportItem[]): ImportItem[] => {
      return nodes.map(node => {
        let action = node.action
        let resolved = node.resolved
        if (node.status === 'conflict' && !node.resolved) {
          action = res
          if (isImageFile(node.name)) {
            resolved = true
          }
        }
        return {
          ...node,
          action,
          resolved,
          children: node.children ? update(node.children) : undefined
        }
      })
    }
    setItems(prev => {
      const updated = update(prev)
      const refreshed = refreshTreeStatus(updated)
      updateStats(refreshed)
      return refreshed
    })
  }, [refreshTreeStatus, updateStats, setItems, setDefaultResolution])

  return {
    changeAction,
    handleDiffResolve,
    updateDefaultResolution
  }
}
