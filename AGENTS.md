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
    -   `src/renderer/src/utils/modelResolution.ts`: Logic for identifying conflicts between packs.
    -   `src/renderer/src/components/modals/DiffViewer`: Components for resolving text, JSON, and image conflicts.
    -   `src/renderer/src/components/modals/ImportDialog.tsx`: The primary workflow for scanning, analyzing, and importing source packs into a target.
-   **Visual Components**:
    -   `src/renderer/src/components/LoadingOverlay.tsx`: Global loading screen.
    -   `src/renderer/src/components/TitleBar.tsx` & `src/renderer/src/components/TopBar.tsx`: Layout and navigation.
-   **State Management**: `src/renderer/src/store/useAppStore.ts` handles the state of the target pack and current merge operations.

## Key Instructions for Agents

1.  **Preserve Visuals**: Always maintain the original app's visual identity (loading screens, status text, UI components).
2.  **Focus on Merging**: Prioritize the workflow of adding source packs to a target pack and resolving conflicts.
3.  **Dependency Awareness**: Use `window.api` (defined in `src/preload`) for all filesystem operations to ensure Electron security and compatibility.
4.  **Verification**: After modifying merge logic, verify that conflict detection and resolution still correctly update the target filesystem.
