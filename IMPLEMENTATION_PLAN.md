# Resource Pack Merger - Implementation Plan

This document outlines the plan to create the **Resource Pack Merger** app, based on the existing **Resource Pack Manager**. The goal is to focus specifically on the workflow of merging multiple resource packs, resolving conflicts, and producing a unified output.

## Project Overview
The app will leverage the conflict detection and resolution logic from the original project but will provide a more streamlined, task-oriented interface for merging.

## Phase 1: Project Setup & Core Logic Extraction
- [ ] **Initialize Project**: Copy the base structure from `Resource Pack manager`.
  - `package.json`, `electron.vite.config.ts`, `tsconfig.json`, `tailwind.config.js`.
  - `src/main`, `src/preload`.
- [ ] **Extract Merging Utilities**:
  - `src/renderer/src/utils/modelResolution.ts` (Core logic for identifying conflicts).
  - `src/renderer/src/components/modals/DiffViewer/*` (JSON/Text/Image conflict resolution).
  - `src/renderer/src/components/modals/ImportDialog.tsx` (The analysis and import sequence).

## Phase 2: UI/UX Redesign for Merging
The new UI will move away from a general "browser" feel and towards a "merging wizard" or "dashboard", while strictly preserving the visual identity and feedback systems of the original app.

- [ ] **Preserve Visual Identity**:
  - Keep [LoadingOverlay.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource%20Pack%20manager/src/renderer/src/components/LoadingOverlay.tsx) for all long-running operations.
  - Retain the styling of [TitleBar.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource%20Pack%20manager/src/renderer/src/components/TitleBar.tsx) and [TopBar.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource%20Pack%20manager/src/renderer/src/components/TopBar.tsx).
  - Ensure [Progress](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource%20Pack%20manager/src/renderer/src/components/ui/progress.tsx) bars and [Badge](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource%20Pack%20manager/src/renderer/src/components/ui/badge.tsx) indicators match the original manager's feedback loop.
  - Implement detailed status text (e.g., "Analyzing pack...", "Scanning textures...") during the merge process to maintain transparency.
- [ ] **Target Selection Screen**:
  - Primary action: "Select Target Pack" (The base pack that will be modified).
  - Optional: "Create New Merged Pack" (Initializes an empty pack).
- [ ] **Source Selection Panel**:
  - Ability to queue multiple source packs (ZIPs or folders).
  - Drag-and-drop support for source packs.
- [ ] **Merge Dashboard**:
  - Replaces the main `Sidebar` and `ModelBrowser`.
  - Lists pending source packs and their analysis status.
  - Quick action buttons: "Analyze", "Resolve Conflicts", "Merge All".
- [ ] **Integrated Conflict Resolver**:
  - Instead of a modal, the `DiffViewer` could be a primary view in the dashboard for a smoother workflow.

## Phase 3: Backend IPC & Utility Adaptation
- [ ] **IPC Handlers**: Keep and refine handlers in `src/main/index.ts`:
  - `readFile`, `writeFile`, `readDir`, `exists`, `getTempDir`.
  - `extractZip`, `onZipProgress`.
  - `countFiles`.
- [ ] **Store Simplification**:
  - Simplify `useAppStore` to focus on `targetPack`, `sourceQueue`, and `conflictList`.
  - Remove logic related to 3D previews, pixel editing, and audio playing if not required.

## Phase 4: Cleanup & Optimization
- [ ] **Remove Unused Components**:
  - Delete `3d/`, `editors/` (TextEditor, PixelEditor, AudioPlayer), `PropertiesPanel.tsx`, etc.
  - This reduces bundle size and project complexity.
- [ ] **Refine Import Sequence**:
  - Improve the `scanDirectory` logic for better performance on very large packs.
  - Add "Bulk Actions" for conflicts (e.g., "Keep All Current", "Overwrite All Incoming").

## Next Steps
1. Copy the core configuration files and folder structure.
2. Verify the build system works in the new directory.
3. Begin extracting and adapting the `ImportDialog` logic into a new `MergeDashboard`.
