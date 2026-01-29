# AGENTS.md

## Build and Test
All changes to the codebase should be tested by building.
To build the application and verify changes:

1.  Open a terminal in the `Resource Pack Merger` directory.
2.  Run `npm run build` to compile the Electron app (Main, Preload, and Renderer processes).
3.  Check for any TypeScript errors or build failures in the output.

## Codebase Context

-   **Target App**: A focused version of the original RPM, specifically for merging resource packs.
-   **Core Merging Logic**: 
    -   `src/renderer/src/utils/modelResolution/`: Modular logic for identifying conflicts.
    -   `src/renderer/src/components/modals/DiffViewer/`: Modular components for resolving conflicts.
        -   `index.tsx`: Main entry point.
        -   `DiffHeader.tsx`, `DiffPanels.tsx`, `DiffFooter.tsx`: UI layout components.
        -   `resolution/`: Specialized resolution UI for JSON and Text.
        -   `jsonDiff.ts`, `contentMerge.ts`: Focused utility logic.
    -   `src/renderer/src/components/modals/ImportDialog/`: Workflow for scanning and importing.
-   **Main Process (IPC)**:
    -   `src/main/ipc/`: Modularized IPC handlers (dialogs, filesystem, zip, etc.).
-   **Visual Components**:
    -   `src/renderer/src/components/layout/`: Extracted App sections (TargetPack, SourceQueue, GlobalActions).
    -   `src/renderer/src/components/LoadingOverlay.tsx`: Global loading screen.
    -   `src/renderer/src/components/TitleBar.tsx`: Layout and navigation.
-   **State Management**: `src/renderer/src/store/useAppStore.ts` handles the state of the target pack and current merge operations.

## Key Instructions for Agents

1.  **Preserve Visuals**: Always maintain the original app's visual identity.
2.  **Focus on Merging**: Prioritize the workflow of adding source packs and resolving conflicts.
3.  **Modular Architecture**: Keep files under 200 lines. Split large components into sub-components, custom hooks (`use...`), and utility files.
4.  **Dependency Awareness**: Use `window.api` for all filesystem operations.
5.  **Verification**: After modifying merge logic, verify that conflict detection and resolution still correctly update the target filesystem.
