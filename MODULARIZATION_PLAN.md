# Codebase Optimization & Modularization Plan

This document outlines the strategy for further optimizing the Resource Pack Merger codebase by breaking down large files into smaller, more manageable modules. Following the guidelines in `AGENTS.md`, we aim to keep most files under **200 lines**.

## Targeted Files for Refactoring

Based on current analysis, the following files exceed the 200-line limit or contain mixed responsibilities that can be better isolated.

### 1. ImportDialog Module
The `ImportDialog` is the most complex component in the app. While already partially split, its core logic and main component are still quite large.

#### `src/renderer/src/components/modals/ImportDialog/useImportLogic.ts` (~421 lines)
*   **Strategy**: Split into functional hooks.
*   **New Modules**:
    *   `useImportState.ts`: Manages basic state (items, conflicts, progress) and stats calculation.
    *   `useImportScanner.ts`: Contains the recursive directory scanning and conflict detection logic.
    *   `useImportActions.ts`: Handles the execution of the import (copying files, ZIP creation, cleanup).
    *   `useTreeManagement.ts`: Logic for updating tree status, cascading actions, and handling manual resolutions.

#### `src/renderer/src/components/modals/ImportDialog/index.tsx` (~380 lines)
*   **Strategy**: Extract UI sections into sub-components.
*   **New Modules**:
    *   `ImportHeader.tsx`: The top section with the pack icon and title.
    *   `ImportProcessing.tsx`: The loading/analyzing state view.
    *   `ImportToolbar.tsx`: The action bar with "Skip All" / "Overwrite All" toggles.
    *   `ImportTree.tsx`: The main `Tree` component wrapper.
    *   `ImportSidebar.tsx`: The conflict list and "Confirm Merge" button.

---

### 2. Model Resolution Utilities
A redundant file exists that should be consolidated into the existing modular structure.

#### `src/renderer/src/utils/modelResolution.ts` (~419 lines)
*   **Strategy**: **DEPRECATE AND REMOVE**.
*   **Action**: Verify that all logic (texture resolution, model loading, indexing) is fully covered by the modules in `src/renderer/src/utils/modelResolution/`.
*   **Improvements to `modelResolution/`**:
    *   Ensure `loader.ts` handles all edge cases from the old file.
    *   Update `paths.ts` to include any missing resolution logic for legacy packs.

---

### 3. Diff Viewer Module
The `DiffViewer` handles complex file comparisons and user resolutions.

#### `src/renderer/src/components/modals/DiffViewer/useDiffLogic.ts` (~216 lines)
*   **Strategy**: Separate content loading from interaction logic.
*   **New Modules**:
    *   `useDiffContent.ts`: Handles reading files, identifying types (JSON/Text/Image), and running the diffing algorithms.
    *   `useSyncScroll.ts`: Dedicated hook for the side-by-side scroll synchronization logic.
    *   `useDiffActions.ts`: Handles user choices, sub-conflict resolutions, and saving the final result.

#### `src/renderer/src/components/modals/DiffViewer/resolution/JsonResolution.tsx` (~227 lines)
*   **Strategy**: Extract specialized resolution views.
*   **New Modules**:
    *   `JsonConflictHeader.tsx`: UI for simple additions/removals.
    *   `JsonConflictResolver.tsx`: The UI for choosing between current, incoming, or both.
    *   `JsonManualEditor.tsx`: The individual property resolution list (when "Resolve Individually" is selected).

---

### 4. UI Components

#### `src/renderer/src/components/ui/ColorPicker.tsx` (~252 lines)
*   **Strategy**: Componentize the picker parts and extract math.
*   **New Modules**:
    *   `colorUtils.ts`: Pure functions for HEX, RGB, and HSV conversions.
    *   `SaturationMap.tsx`: The 2D saturation/value selection area.
    *   `HueSlider.tsx`: The horizontal hue slider.
    *   `ColorInputs.tsx`: The numeric and hex input fields.

---

### 5. Global State & App Logic

#### `src/renderer/src/store/useAppStore.ts` (~172 lines)
*   **Strategy**: While under 200 lines, it mixes types and implementation.
*   **Action**: Move interfaces to `src/renderer/src/store/types.ts` and constants to `src/renderer/src/store/constants.ts`.

#### `src/renderer/src/App.tsx` (~129 lines)
*   **Strategy**: Move drag-and-drop and ZIP orchestration logic.
*   **New Module**: `src/renderer/src/hooks/useAppLogic.ts` to handle the `unzipPack`, `unzipTarget`, and `handleDrop` functions, keeping the main `App` component purely for layout.

---

## Implementation Roadmap

1.  **Phase 1: Cleanup**: Remove `src/renderer/src/utils/modelResolution.ts` after verifying the modular replacement.
2.  **Phase 2: Import Workflow**: Modularize `useImportLogic.ts` and `ImportDialog/index.tsx`.
3.  **Phase 3: Diff Viewer**: Refactor `useDiffLogic.ts` and `JsonResolution.tsx`.
4.  **Phase 4: UI & Global State**: Extract `ColorPicker` parts and clean up `useAppStore.ts`.
5.  **Phase 5: App Logic**: Extract `useAppLogic.ts` from `App.tsx`.

## Success Criteria
-   All new files are under 200 lines.
-   No regression in merge accuracy or conflict detection.
-   Improved HMR (Hot Module Replacement) performance due to smaller modules.
-   Cleaner component tree and more readable business logic.
