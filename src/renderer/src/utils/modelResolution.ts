
// Helper to resolve texture paths
const resolveTexturePath = async (modelPath: string, textureRef: string): Promise<string | null> => {
  try {
    // "minecraft:item/sword" -> "item/sword"
    let namespace = 'minecraft'
    let path = textureRef
    
    if (textureRef.includes(':')) {
      const parts = textureRef.split(':')
      namespace = parts[0]
      path = parts[1]
    }

    const root = getPackRoot(modelPath)
    if (!root) return null

    // Construct absolute path
    const texturePath = `${root}/assets/${namespace}/textures/${path}.png`
    
    // Debug logging for specific namespaces like qualityarmory
    if (namespace === 'qualityarmory') {
        // console.log(`Resolving qualityarmory texture: ${textureRef} -> ${texturePath}`)
    }

    if (await window.api.exists(texturePath)) {
      return texturePath
    }

    // Fallback: Check for root-level textures (Legacy/Oraxen/Custom)
    // "default/battle_axe" -> "root/textures/default/battle_axe.png"
    // "block/stone" -> "root/textures/block/stone.png"
    const rootTexturePath = `${root}/textures/${textureRef}.png`
    if (await window.api.exists(rootTexturePath)) {
      return rootTexturePath
    }
    
    // Fallback 2: Check for root-level without folder prefix if simple name?
    // Not common, but possible.

    return null
  } catch (e) {
    console.error("Error resolving texture path", e)
    return null
  }
}

// Find associated model file (textures/A/B.png -> models/A/B.json)
export const findAssociatedModel = async (texturePath: string): Promise<string | null> => {
  try {
    const normalizedPath = texturePath.replace(/\\/g, '/')
    const parts = normalizedPath.split('/')
    const textureIdx = parts.lastIndexOf('textures')
    
    if (textureIdx === -1) return null
    
    const basePath = parts.slice(0, textureIdx).join('/')
    const relDir = parts.slice(textureIdx + 1, -1).join('/')
    const filename = parts[parts.length - 1]
    const basename = filename.substring(0, filename.lastIndexOf('.'))
    
    const modelPath = `${basePath}/models/${relDir}/${basename}.json`
    
    if (await window.api.exists(modelPath)) {
      return modelPath
    }
    
    return null
  } catch (e) {
    console.error("Error finding associated model", e)
    return null
  }
}

const getPackRoot = (modelPath: string) => {
  const normalized = modelPath.replace(/\\/g, '/')
  
  // Standard
  const assetsIdx = normalized.toLowerCase().lastIndexOf('/assets/')
  if (assetsIdx !== -1) {
    return normalized.substring(0, assetsIdx)
  }
  
  // Non-Standard (Root models)
  const modelsIdx = normalized.toLowerCase().lastIndexOf('/models/')
  if (modelsIdx !== -1) {
    return normalized.substring(0, modelsIdx)
  }

  return null
}

const BUILTIN_MODELS: Record<string, any> = {
  'minecraft:block/block': {
    elements: [
      {
        from: [0, 0, 0],
        to: [16, 16, 16],
        faces: {
          down: { uv: [0, 0, 16, 16], texture: '#down', cullface: 'down' },
          up: { uv: [0, 0, 16, 16], texture: '#up', cullface: 'up' },
          north: { uv: [0, 0, 16, 16], texture: '#north', cullface: 'north' },
          south: { uv: [0, 0, 16, 16], texture: '#south', cullface: 'south' },
          west: { uv: [0, 0, 16, 16], texture: '#west', cullface: 'west' },
          east: { uv: [0, 0, 16, 16], texture: '#east', cullface: 'east' }
        }
      }
    ]
  },
  'minecraft:block/cube': {
    parent: 'minecraft:block/block'
  },
  'minecraft:block/cube_all': {
    parent: 'minecraft:block/cube',
    textures: {
      particle: '#all',
      down: '#all',
      up: '#all',
      north: '#all',
      east: '#all',
      south: '#all',
      west: '#all'
    }
  },
  'minecraft:block/cube_column': {
    parent: 'minecraft:block/cube',
    textures: {
      particle: '#side',
      down: '#end',
      up: '#end',
      north: '#side',
      east: '#side',
      south: '#side',
      west: '#side'
    }
  },
  'minecraft:block/orientable': {
    parent: 'minecraft:block/cube',
    textures: {
      particle: '#side',
      down: '#top',
      up: '#top',
      north: '#front',
      east: '#side',
      south: '#side',
      west: '#side'
    }
  },
  'minecraft:block/cross': {
    elements: [
      {
        from: [0.8, 0, 8],
        to: [15.2, 16, 8],
        rotation: { origin: [8, 8, 8], axis: 'y', angle: 45 },
        shade: false,
        faces: {
          north: { uv: [0, 0, 16, 16], texture: '#cross' },
          south: { uv: [0, 0, 16, 16], texture: '#cross' }
        }
      },
      {
        from: [8, 0, 0.8],
        to: [8, 16, 15.2],
        rotation: { origin: [8, 8, 8], axis: 'y', angle: 45 },
        shade: false,
        faces: {
          west: { uv: [0, 0, 16, 16], texture: '#cross' },
          east: { uv: [0, 0, 16, 16], texture: '#cross' }
        }
      }
    ]
  },
  'minecraft:block/tinted_cross': {
    parent: 'minecraft:block/cross'
  }
}

const resolveModelPath = async (parentRef: string, currentModelPath: string): Promise<string | null> => {
  // parentRef: "minecraft:item/generated" or "item/generated"
  let namespace = 'minecraft'
  let path = parentRef
  
  if (parentRef.includes(':')) {
    const parts = parentRef.split(':')
    namespace = parts[0]
    path = parts[1]
  }

  const root = getPackRoot(currentModelPath)
  if (!root) return null

  const absPath = `${root}/assets/${namespace}/models/${path}.json`
  if (await window.api.exists(absPath)) {
    return absPath
  }
  return null
}

export enum ModelType {
  EXTRUDED = 'EXTRUDED',
  CUSTOM = 'CUSTOM',
  ALIAS = 'ALIAS',
  UNKNOWN = 'UNKNOWN'
}

export const classifyModelType = (json: any): ModelType => {
  // 1. Check for elements (Custom Model)
  if (json.elements && Array.isArray(json.elements) && json.elements.length > 0) {
    return ModelType.CUSTOM
  }

  // 2. Check for parent
  if (json.parent) {
    const p = json.parent.toLowerCase()
    // Standard parents that imply extrusion
    if (p.includes('item/generated') || p.includes('item/handheld') || p.includes('builtin/generated')) {
      return ModelType.EXTRUDED
    }
    // Other parents might be custom models (need recursion, but here we just flag as ALIAS/Inherited)
    return ModelType.ALIAS
  }

  // 3. Fallback: If only textures are defined but no parent/elements?
  // Usually this is invalid or abstract, but standard behavior is "nothing" or "block" depending on context.
  // For safety, UNKNOWN.
  return ModelType.UNKNOWN
}

export const loadModel = async (modelPath: string): Promise<any> => {
  try {
    // 1. Check if modelPath itself is a builtin reference
    // (This happens during recursion if resolveModelPath returns a minecraft: ref)
    if (modelPath.startsWith('minecraft:')) {
      const builtin = BUILTIN_MODELS[modelPath]
      if (builtin) {
        // Builtin models might also have parents (e.g. cube_all -> cube)
        if (builtin.parent) {
          const parentJson = await loadModel(builtin.parent)
          return mergeModels(parentJson, builtin)
        }
        return builtin
      }
    }

    const text = await window.api.readFile(modelPath, 'text')
    const json = JSON.parse(text)

    // Handle inheritance deeply
    if (json.parent) {
      const parentRef = json.parent.includes(':') ? json.parent : `minecraft:${json.parent}`
      const parentPath = await resolveModelPath(json.parent, modelPath)
      
      // If parent is found on disk, load it recursively
      if (parentPath) {
        const parentJson = await loadModel(parentPath)
        return mergeModels(parentJson, json)
      } 
      
      // If parent NOT on disk, check if it's a builtin
      const builtin = BUILTIN_MODELS[parentRef]
      if (builtin) {
        const parentJson = await loadModel(parentRef)
        return mergeModels(parentJson, json)
      }
    }
    
    return json
  } catch (e) {
    console.error("Failed to load model", modelPath, e)
    return null
  }
}

const mergeModels = (parentJson: any, childJson: any) => {
  return {
    ...parentJson,
    ...childJson,
    textures: {
      ...(parentJson.textures || {}),
      ...(childJson.textures || {})
    },
    display: {
      ...(parentJson.display || {}),
      ...(childJson.display || {})
    },
    elements: childJson.elements || parentJson.elements,
    texture_size: childJson.texture_size || parentJson.texture_size,
  }
}

// Recursively resolve texture variables
export const resolveTextureMap = async (modelPath: string, modelJson: any): Promise<Record<string, string>> => {
  const resolvedTextures: Record<string, string> = {}
  
  try {
    // We should ideally use loadModel to get the full JSON with parents merged
    // But for performance in findAllModelsUsingTexture, we might want to avoid full recursive loading if possible.
    // However, if textures are inherited, we MUST load parents.
    // Let's use the provided modelJson but check if it has textures. 
    // If we are calling this from findAllModelsUsingTexture, we might want to ensure we have the full picture.
    
    // Check if we need to load parent for textures?
    // If modelJson comes from loadModel, it's already merged.
    // If it comes from raw JSON.parse in findAllModelsUsingTexture, it is NOT merged.
    
    let workingJson = modelJson
    if (modelJson.parent && (!modelJson.textures || Object.keys(modelJson.textures).length === 0)) {
       // If no textures in child, we MUST load parent to find any textures.
       // Actually, we should probably just call loadModel if we suspect we need parents.
       // But loadModel reads file again.
       
       // For findAllModelsUsingTexture, we are iterating files.
       // We can try to resolve based on what we have.
       
       // Note: findAllModelsUsingTexture passes raw JSON.
    }
    
    const textures = workingJson.textures || {}
    
    // Pass 1: Resolve all direct references
    for (const [key, val] of Object.entries(textures)) {
      if (typeof val === 'string') {
        if (!val.startsWith('#')) {
          const path = await resolveTexturePath(modelPath, val)
          if (path) {
            resolvedTextures[key] = path
            // Also map with hash for easier lookup
            resolvedTextures[`#${key}`] = path
          }
        }
      }
    }
    
    // Pass 2: Resolve variables
    // E.g. "particle": "#layer0"
    let changed = true
    while (changed) {
      changed = false
      for (const [key, val] of Object.entries(textures)) {
        if (typeof val === 'string' && val.startsWith('#')) {
          const targetKey = val // e.g. "#layer0"
          if (resolvedTextures[targetKey] && !resolvedTextures[key]) {
            resolvedTextures[key] = resolvedTextures[targetKey]
            resolvedTextures[`#${key}`] = resolvedTextures[targetKey]
            changed = true
          }
        }
      }
    }
    
    return resolvedTextures
  } catch (e) {
    console.error("Error resolving texture map", e)
    return {}
  }
}

// Legacy single texture finder (kept for backward compatibility if needed, but updated logic)
export const findAssociatedTexture = async (modelPath: string, modelJson: any): Promise<string | null> => {
  const map = await resolveTextureMap(modelPath, modelJson)
  // Return layer0 or first available
  return map['layer0'] || map['#layer0'] || Object.values(map)[0] || null
}

const readDirRecursive = async (dir: string): Promise<string[]> => {
  try {
    const entries = await window.api.readDir(dir)
    const files: string[] = []
    for (const entry of entries) {
      if (entry.isDirectory) {
        files.push(...await readDirRecursive(entry.path))
      } else {
        files.push(entry.path)
      }
    }
    return files
  } catch (e) {
    return []
  }
}

export const findAllModelsUsingTexture = async (texturePath: string): Promise<string[]> => {
  // Deprecated: prefer using cache
  return []
}

export const indexModels = async (rootPath: string): Promise<Record<string, string[]>> => {
  const cache: Record<string, string[]> = {}
  
  const processModelFile = async (file: string) => {
    try {
      // Load FULL model to resolve all textures properly
      const json = await loadModel(file)
      if (json) {
        const map = await resolveTextureMap(file, json)
        
        Object.values(map).forEach(texPath => {
          const normTex = texPath.replace(/\\/g, '/').toLowerCase()
          if (!cache[normTex]) {
            cache[normTex] = []
          }
          if (!cache[normTex].includes(file)) {
            cache[normTex].push(file)
          }
        })
      }
    } catch (e) {
      console.warn("Failed to index model", file, e)
    }
  }

  try {
    // 1. Scan Standard Assets (assets/*/models)
    const assetsPath = `${rootPath}/assets`
    if (await window.api.exists(assetsPath)) {
      const namespaces = await window.api.readDir(assetsPath)
      
      for (const ns of namespaces) {
        if (ns.isDirectory) {
          const modelsPath = `${ns.path}/models`
          if (await window.api.exists(modelsPath)) {
            const files = await readDirRecursive(modelsPath)
            const jsonFiles = files.filter(f => f.endsWith('.json'))
            
            for (const file of jsonFiles) {
              await processModelFile(file)
            }
          }
        }
      }
    }

    // 2. Scan Root Models (root/models) - Legacy/Oraxen
    const rootModelsPath = `${rootPath}/models`
    if (await window.api.exists(rootModelsPath)) {
      const files = await readDirRecursive(rootModelsPath)
      const jsonFiles = files.filter(f => f.endsWith('.json'))
      for (const file of jsonFiles) {
        await processModelFile(file)
      }
    }

  } catch (e) {
    console.error("Error indexing models", e)
  }
  
  return cache
}
