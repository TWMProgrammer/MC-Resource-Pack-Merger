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
