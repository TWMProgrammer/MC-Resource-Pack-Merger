# Codebase Refactoring Plan: Modularization & Scalability

This document outlines the plan to refactor the Resource Pack Merger codebase to improve maintainability, readability, and adherence to industry standards. The primary goal is to ensure that most files remain under **200 lines** by extracting cohesive logic into smaller, focused modules.

## Core Refactoring Principles

1.  **Extract Business Logic**: Move complex state management and side effects into custom React hooks (`use...`).
2.  **Component Decomposition**: Split large components into smaller sub-components stored in dedicated directories.
3.  **Utility Centralization**: Move pure helper functions and constants into separate files (`utils.ts`, `constants.ts`).
4.  **Type Isolation**: Define complex interfaces and types in a `types.ts` file within the module directory.
5.  **IPC Separation**: Group Electron IPC handlers by functional domain (e.g., Filesystem, Zip, Dialogs).

## Targeted Files for Splitting

The following 8 files have been identified as primary targets based on their size and complexity.

### 1. [ImportDialog.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource Pack Merger/src/renderer/src/components/modals/ImportDialog.tsx) (~812 lines)
*   **Target Structure**: `src/renderer/src/components/modals/ImportDialog/`
*   **New Modules**:
    *   `index.tsx`: Main dialog container and layout.
    *   `useImportLogic.ts`: Logic for directory scanning, conflict analysis, and the final import process.
    *   `ImportNode.tsx`: Individual tree item renderer for the file list.
    *   `types.ts`: Interfaces for `ImportItem`, `Conflict`, and state.
    *   `utils.ts`: Helper functions like `isDeepEqual` and path normalization.

### 2. [modelResolution.ts](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource Pack Merger/src/renderer/src/utils/modelResolution.ts) (~419 lines)
*   **Target Structure**: `src/renderer/src/utils/modelResolution/`
*   **New Modules**:
    *   `loader.ts`: Recursive model loading logic with parent inheritance.
    *   `paths.ts`: Logic for resolving Minecraft texture and model paths.
    *   `indexer.ts`: Functions for scanning and indexing pack contents.
    *   `minecraftModels.ts`: Hardcoded definitions for built-in Minecraft models.

### 3. [DiffViewer/index.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource Pack Merger/src/renderer/src/components/modals/DiffViewer/index.tsx) (~403 lines)
*   **Target Structure**: `src/renderer/src/components/modals/DiffViewer/`
*   **New Modules**:
    *   `index.tsx`: Main diff viewer layout.
    *   `useDiffLoader.ts`: Hook for loading content and calculating diffs between files.
    *   `DiffPanels.tsx`: The side-by-side view component.
    *   `DiffFooter.tsx`: Action buttons (Apply, Cancel) and resolution status.

### 4. [main/index.ts](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource Pack Merger/src/main/index.ts) (~365 lines)
*   **Target Structure**: `src/main/ipc/`
*   **New Modules**:
    *   `dialogs.ts`: IPC handlers for native folder/file pickers.
    *   `filesystem.ts`: IPC handlers for reading, writing, and deleting files.
    *   `zip.ts`: IPC handlers for extraction and compression (fflate/PowerShell).
    *   `cleanup.ts`: Logic for managing temporary directories.

### 5. [ResolutionBlock.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource Pack Merger/src/renderer/src/components/modals/DiffViewer/ResolutionBlock.tsx) (~339 lines)
*   **Target Structure**: `src/renderer/src/components/modals/DiffViewer/ResolutionBlock/`
*   **New Modules**:
    *   `index.tsx`: Main resolution container.
    *   `JsonResolution.tsx`: Specialized UI for resolving JSON-key conflicts.
    *   `TextResolution.tsx`: Specialized UI for resolving text-line conflicts.
    *   `ConflictRow.tsx`: Individual draggable/sortable conflict items.

### 6. [App.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource Pack Merger/src/renderer/src/App.tsx) (~282 lines)
*   **Target Structure**: `src/renderer/src/components/layout/`
*   **New Modules**:
    *   `TargetPackSection.tsx`: Component for selecting and displaying the target pack.
    *   `SourceQueueSection.tsx`: Component for the queue of packs to be merged.
    *   `GlobalActions.tsx`: "Merge All", "Clear All", and global progress.

### 7. [ColorPicker.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource Pack Merger/src/renderer/src/components/ui/ColorPicker.tsx) (~235 lines)
*   **Target Structure**: `src/renderer/src/components/ui/ColorPicker/`
*   **New Modules**:
    *   `index.tsx`: Main color picker composition.
    *   `SaturationMap.tsx`: The 2D saturation/value selection area.
    *   `HueSlider.tsx`: The vertical hue selection slider.
    *   `colorMath.ts`: Pure functions for HSV/RGB/Hex conversions.

### 8. [DiffViewer/utils.ts](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource Pack Merger/src/renderer/src/components/modals/DiffViewer/utils.ts) (~219 lines)
*   **Target Structure**: `src/renderer/src/components/modals/DiffViewer/utils/`
*   **New Modules**:
    *   `jsonDiff.ts`: Logical diffing logic for nested JSON objects.
    *   `contentMerge.ts`: Logic for joining resolved lines/keys back into a file string.

## Implementation Roadmap

1.  **Preparation**: Create the new directory structures.
2.  **Phase 1 (Core Logic)**: Refactor `modelResolution.ts` and `main/index.ts` to stabilize the foundation.
3.  **Phase 2 (Import Workflow)**: Refactor `ImportDialog.tsx` as it is the most critical UI component.
4.  **Phase 3 (Diffing Engine)**: Refactor `DiffViewer` and its utilities.
5.  **Phase 4 (UI Cleanup)**: Refactor `App.tsx`, `ResolutionBlock.tsx`, and `ColorPicker.tsx`.
6.  **Verification**: Continuous builds and manual merge tests to ensure zero regression.
