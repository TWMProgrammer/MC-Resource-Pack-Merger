# Minecraft Resource Pack Merger

A specialized tool for merging multiple Minecraft resource packs, resolving conflicts, and maintaining a unified assets directory.

## Features

- **Conflict Detection**: Automatically identifies overlapping files between packs.
- **Visual Diff Viewer**: Side-by-side comparison and resolution for:
  - **JSON/Text**: Line-by-line and logical JSON merging.
  - **Images**: Visual side-by-side comparison for textures.
  - **Binary**: File-level replacement or skipping.
- **Batch Processing**: Merge entire folders or ZIP files into a target pack.
- **Visual Feedback**: Retains the polished UI of the original manager, including loading screens, progress bars, and status updates.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- npm

### Installation

1. Navigate to the project directory:
   ```bash
   cd "Resource Pack Merger"
   ```
2. Install dependencies:
   ```bash
   npm install
   ```

### Development

Run the app in development mode:
```bash
npm run dev
```

### Build

Build the production executable:
```bash
npm run build
```