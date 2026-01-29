import * as Diff from 'diff'
import { MergeBlock, SubConflict } from './types'

export const logicalJsonDiff = (current: any, incoming: any): MergeBlock[] | null => {
  if (typeof current !== 'object' || current === null || typeof incoming !== 'object' || incoming === null) {
    return null
  }

  const blocks: MergeBlock[] = []
  let id = 0

  const allKeys = Array.from(new Set([...Object.keys(current), ...Object.keys(incoming)]))

  allKeys.forEach((key) => {
    const valC = current[key]
    const valI = incoming[key]

    if (valC !== undefined && valI !== undefined && JSON.stringify(valC) === JSON.stringify(valI)) {
      blocks.push({
        id: id++,
        type: 'equal',
        key,
        current: valC,
        isJsonBlock: true
      })
    } else if (valC !== undefined && valI === undefined) {
      blocks.push({
        id: id++,
        type: 'removal',
        key,
        current: valC,
        isJsonBlock: true,
        choice: 'current'
      })
    } else if (valC === undefined && valI !== undefined) {
      blocks.push({
        id: id++,
        type: 'addition',
        key,
        incoming: valI,
        isJsonBlock: true,
        choice: 'incoming'
      })
    } else {
      // Conflict
      const block: MergeBlock = {
        id: id++,
        type: 'conflict',
        key,
        current: valC,
        incoming: valI,
        isJsonBlock: true,
        choice: 'current'
      }

      // If both are objects, create sub-conflicts
      if (typeof valC === 'object' && valC !== null && typeof valI === 'object' && valI !== null && !Array.isArray(valC) && !Array.isArray(valI)) {
        block.choice = 'manual' // Default to manual resolution
        const subKeys = Array.from(new Set([...Object.keys(valC), ...Object.keys(valI)]))
        const subConflicts: SubConflict[] = subKeys.map(sk => {
          const scValC = valC[sk]
          const scValI = valI[sk]
          
          let type: SubConflict['type'] = 'conflict'
          let choice: SubConflict['choice'] = 'current'
          
          if (scValC !== undefined && scValI !== undefined) {
            if (JSON.stringify(scValC) === JSON.stringify(scValI)) {
              type = 'equal'
            } else {
              type = 'conflict'
            }
          } else if (scValC !== undefined) {
            type = 'removal'
            choice = 'current'
          } else {
            type = 'addition'
            choice = 'incoming'
          }

          return {
            key: sk,
            type,
            current: scValC,
            incoming: scValI,
            choice
          }
        })
        block.subConflicts = subConflicts
      }

      blocks.push(block)
    }
  })

  return blocks
}

export const combineBlocks = (
  first: string | undefined,
  second: string | undefined,
  blockIndex: number,
  blocks: MergeBlock[],
  isJson: boolean
) => {
  let f = first || ''
  let s = second || ''
  if (!f) return s
  if (!s) return f
  if (!isJson) return f + s

  // Handle missing structural openers (e.g., '{' or '[') if they were matched in the Equal block above
  if (blockIndex > 0) {
    const prevBlock = blocks[blockIndex - 1]
    if (prevBlock && prevBlock.type === 'equal' && typeof prevBlock.current === 'string') {
      const lines = prevBlock.current.split('\n').filter((line: string) => line.trim().length > 0)
      const lastLine = lines[lines.length - 1] || ''
      const trimmedLastLine = lastLine.trim()

      const isOpener = trimmedLastLine === '{' || trimmedLastLine === '[' || trimmedLastLine.endsWith('{') || trimmedLastLine.endsWith('[')
      const secondAlreadyHasOpener = s.trimStart().startsWith('{') || s.trimStart().startsWith('[')

      if (isOpener && !secondAlreadyHasOpener) {
        s = lastLine + '\n' + s
      }
    }
  }

  // Handle missing structural closers (e.g., '}' or ']') if they are in the Equal block below
  if (blockIndex < blocks.length - 1) {
    const nextBlock = blocks[blockIndex + 1]
    if (nextBlock && nextBlock.type === 'equal' && typeof nextBlock.current === 'string') {
      const lines = nextBlock.current.split('\n').filter((line: string) => line.trim().length > 0)
      const firstLine = lines[0] || ''
      const trimmedFirstLine = firstLine.trim()

      const isCloser = trimmedFirstLine === '}' || trimmedFirstLine === ']' || trimmedFirstLine.startsWith('}') || trimmedFirstLine.startsWith(']')
      const firstAlreadyHasCloser = f.trimEnd().endsWith('}') || f.trimEnd().endsWith(']')

      if (isCloser && !firstAlreadyHasCloser) {
        const trailingWhitespace = f.slice(f.trimEnd().length)
        f = f.trimEnd() + '\n' + firstLine + (trailingWhitespace.includes('\n') ? trailingWhitespace : '\n')
      }
    }
  }

  const trimmedF = f.trimEnd()
  const trimmedS = s.trimStart()

  if (!trimmedF || !trimmedS) return f + s

  const needsComma =
    /[}\]"0-9el]$/.test(trimmedF) &&
    /^[\[{"0-9tfn\-]/.test(trimmedS) &&
    !trimmedF.endsWith(',')

  if (needsComma) {
    const trailing = f.slice(trimmedF.length)
    if (trailing.includes('\n')) {
      return trimmedF + ',' + trailing + s
    }
    return trimmedF + ', ' + s
  }
  return f + s
}

export const getJoinedContent = (blocksToJoin: MergeBlock[], fileType: string, isJson: boolean) => {
  if (fileType !== 'text') return ''

  if (isJson && blocksToJoin.some(b => b.isJsonBlock)) {
    const result: any = {}
    blocksToJoin.forEach(b => {
      if (!b.key) return
      if (b.type === 'equal' || b.choice === 'current') {
        result[b.key] = b.current
      } else if (b.choice === 'incoming') {
        result[b.key] = b.incoming
      } else if (b.choice === 'manual' && b.subConflicts) {
        const subResult: any = {}
        b.subConflicts.forEach(sc => {
          if (sc.type === 'equal' || sc.choice === 'current') {
            if (sc.current !== undefined) subResult[sc.key] = sc.current
          } else if (sc.choice === 'incoming') {
            if (sc.incoming !== undefined) subResult[sc.key] = sc.incoming
          } else if (sc.choice === 'both') {
            const c = sc.current
            const i = sc.incoming
            if (Array.isArray(c) && Array.isArray(i)) {
              subResult[sc.key] = [...c, ...i]
            } else if (typeof c === 'object' && c !== null && typeof i === 'object' && i !== null) {
              subResult[sc.key] = { ...c, ...i }
            } else {
              subResult[sc.key] = [c, i]
            }
          }
        })
        result[b.key] = subResult
      } else if (b.choice === 'both' || b.choice === 'both-current-first') {
        const c = b.current
        const i = b.incoming
        if (Array.isArray(c) && Array.isArray(i)) {
          result[b.key] = [...c, ...i]
        } else if (typeof c === 'object' && c !== null && typeof i === 'object' && i !== null) {
          result[b.key] = { ...c, ...i }
        } else {
          result[b.key] = [c, i]
        }
      } else if (b.choice === 'both-incoming-first') {
        const c = b.current
        const i = b.incoming
        if (Array.isArray(c) && Array.isArray(i)) {
          result[b.key] = [...i, ...c]
        } else if (typeof c === 'object' && c !== null && typeof i === 'object' && i !== null) {
          result[b.key] = { ...i, ...c }
        } else {
          result[b.key] = [i, c]
        }
      }
    })
    return JSON.stringify(result, null, 2)
  }

  const contentParts: string[] = []
  blocksToJoin.forEach((b) => {
    let content = ''
    if (b.type === 'equal') {
      content = b.current || ''
    } else {
      if (b.choice === 'current') {
        content = b.current || ''
      } else if (b.choice === 'incoming') {
        content = b.incoming || ''
      } else if (b.choice === 'both' || b.choice === 'both-current-first') {
        content = (b.current || '') + (b.incoming || '')
      } else if (b.choice === 'both-incoming-first') {
        content = (b.incoming || '') + (b.current || '')
      }
    }
    if (content) contentParts.push(content)
  })

  return contentParts.join('')
}
