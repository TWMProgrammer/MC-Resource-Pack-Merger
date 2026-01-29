export const getPackRoot = (modelPath: string) => {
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

// Helper to resolve texture paths
export const resolveTexturePath = async (modelPath: string, textureRef: string): Promise<string | null> => {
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
    
    if (await window.api.exists(texturePath)) {
      return texturePath
    }

    // Fallback: Check for root-level textures (Legacy/Oraxen/Custom)
    const rootTexturePath = `${root}/textures/${textureRef}.png`
    if (await window.api.exists(rootTexturePath)) {
      return rootTexturePath
    }
    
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

export const resolveModelPath = async (parentRef: string, currentModelPath: string): Promise<string | null> => {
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
