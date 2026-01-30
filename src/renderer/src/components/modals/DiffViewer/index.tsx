import { DiffViewerProps } from './types'
import { Dialog, DialogContent } from '../../ui/dialog'
import { useDiffLogic } from './useDiffLogic'
import { DiffHeader } from './DiffHeader'
import { DiffPanels } from './DiffPanels'
import { DiffFooter } from './DiffFooter'

export const DiffViewer = ({ currentPath, importPath, importRoot, relPath, onClose, onResolve }: DiffViewerProps) => {
  const {
    loading,
    blocks,
    setBlocks,
    fileType,
    error,
    isJson,
    currentSize,
    importSize,
    currentImgData,
    importImgData,
    leftScrollRef,
    rightScrollRef,
    handleScroll,
    handleChoice,
    handleSubChoice,
    handleMoveSub,
    handleReorderSub,
    handleSave,
    previewContent
  } = useDiffLogic(currentPath, importPath, onResolve, importRoot, relPath)

  if (loading) return <div className="p-8 text-white">Loading diff...</div>

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent hideClose className="max-w-7xl h-[90vh] flex flex-col p-0 gap-0 bg-[#0a0a0a] border-white/5 overflow-hidden shadow-2xl rounded-2xl">
        <DiffHeader currentPath={currentPath} fileType={fileType} />

        <div className="flex-1 overflow-hidden bg-[#0a0a0a] relative">
          <DiffPanels
            error={error}
            fileType={fileType}
            isJson={isJson}
            blocks={blocks}
            setBlocks={setBlocks}
            previewContent={previewContent}
            currentSize={currentSize}
            importSize={importSize}
            currentImgData={currentImgData}
            importImgData={importImgData}
            leftScrollRef={leftScrollRef}
            rightScrollRef={rightScrollRef}
            handleScroll={handleScroll}
            handleChoice={handleChoice}
            handleSubChoice={handleSubChoice}
            handleMoveSub={handleMoveSub}
            handleReorderSub={handleReorderSub}
          />
        </div>

        <DiffFooter
          fileType={fileType}
          onClose={onClose}
          onResolve={onResolve}
          onSave={handleSave}
        />
      </DialogContent>
    </Dialog>
  )
}
