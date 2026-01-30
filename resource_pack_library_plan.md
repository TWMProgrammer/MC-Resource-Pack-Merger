# Plan: Integrating Minecraft Resource Pack Library

This document outlines the plan to integrate the `@xmcl/resourcepack` library into the Resource Pack Merger to simplify the codebase, improve robustness, and align with Minecraft's internal logic.

## 1. Objectives
- **Simplify Code**: Replace manual ZIP handling, path manipulation, and metadata parsing with library calls.
- **Improve Robustness**: Use industry-standard logic for resource location mapping and pack validation.
- **Enhanced Features**: Enable better support for Minecraft-specific formats (e.g., animated textures, model metadata).

## 2. Selected Library: `@xmcl/resourcepack`
Already present in `package.json`, this library provides:
- Unified API for reading from both ZIP files and directories.
- Built-in `pack.mcmeta` and `pack.png` (icon) parsers.
- `ResourceLocation` system for standardizing asset paths (e.g., `minecraft:textures/block/dirt`).
- `ResourceManager` for handling resource layering and conflict detection.

## 3. Key Integration Areas

### A. Metadata & Icon Extraction
Currently, [filesystem.ts](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource%20Pack%20Merger/src/main/ipc/filesystem.ts) manually unzips and searches for `pack.png`.
- **Proposed Change**: Use `ResourcePack.readIcon(path)` and `ResourcePack.readPackMeta(path)`.
- **Benefit**: Cleaner IPC handlers and faster execution by avoiding full ZIP scans.

### B. Pack Validation & Extraction
Currently, [useImportLogic.ts](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource%20Pack%20Merger/src/renderer/src/components/modals/ImportDialog/useImportLogic.ts) manually extracts ZIPs and checks for nested `pack.mcmeta` files.
- **Proposed Change**: Use `ResourcePack.open(path)` which automatically handles ZIP/folder detection and provides a unified interface.
- **Benefit**: Eliminates the need for manual temp directory management and extraction logic in the renderer.

### C. Resource Location Mapping
The app currently relies on raw file paths.
- **Proposed Change**: Use `ResourceLocation.ofTexturePath`, `ofModelPath`, etc.
- **Benefit**: Standardizes how files are identified across different packs, making conflict detection more reliable.

### D. Visual Improvements
[minecraftColors.tsx](file:///c:/Users/Administrator/Desktop/Devving/Minecraft/RPM/Resource%20Pack%20Merger/src/renderer/src/utils/minecraftColors.tsx) manually parses color codes.
- **Proposed Change**: Consider adding `@xmcl/text-component` to handle complex Minecraft text (including JSON format).
- **Benefit**: Full support for all Minecraft formatting options in the UI.

## 4. Proposed Implementation Steps

1. **Main Process Update**:
   - Refactor `src/main/ipc/filesystem.ts` to use `@xmcl/resourcepack` for icons and metadata.
   - Update `src/main/ipc/zip.ts` if any specialized extraction is still needed, otherwise delegate to the library.

2. **Renderer Logic Update**:
   - Update `useImportScanner.ts` to work with `ResourcePack` objects instead of raw file paths.
   - Refactor conflict detection to use `ResourceLocation` for comparison.

3. **UI Enhancements**:
   - Replace manual color parsing in `SourceQueueSection.tsx` and other areas with a standard renderer.

## 5. Verification Plan
- **Conflict Detection**: Verify that identical assets in different packs are still correctly flagged.
- **ZIP Support**: Ensure ZIP-based resource packs are still handled correctly without manual extraction.
- **Performance**: Monitor analysis speed for large resource packs (1000+ files).
