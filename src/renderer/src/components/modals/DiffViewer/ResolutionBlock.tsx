import { MergeBlock, SubConflict } from './types'
import { JsonResolution } from './resolution/JsonResolution'
import { TextResolution } from './resolution/TextResolution'

interface ResolutionBlockProps {
    block: MergeBlock
    onChoice: (id: number, choice: MergeBlock['choice']) => void
    onSubChoice: (blockId: number, subKey: string, choice: SubConflict['choice']) => void
    onReorderSub: (blockId: number, subKey: string, direction: 'up' | 'down') => void
    onMoveSub: (blockId: number, fromIndex: number, toIndex: number) => void
}

export const ResolutionBlock = (props: ResolutionBlockProps) => {
    if (props.block.isJsonBlock) {
        return <JsonResolution {...props} />
    }
    return <TextResolution block={props.block} onChoice={props.onChoice} />
}
