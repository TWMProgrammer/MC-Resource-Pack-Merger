import { BUILTIN_MODELS } from './minecraftModels'
import { resolveModelPath, resolveTexturePath } from './paths'

export enum ModelType {
  EXTRUDED = 'EXTRUDED',
  CUSTOM = 'CUSTOM',
  ALIAS = 'ALIAS',
  UNKNOWN = 'UNKNOWN'
}

export const classifyModelType = (json: any): ModelType => {
  if (json.elements && Array.isArray(json.elements) && json.elements.length > 0) {
    return ModelType.CUSTOM
  }

  if (json.parent) {
    const p = json.parent.toLowerCase()
    if (p.includes('item/generated') || p.includes('item/handheld') || p.includes('builtin/generated')) {
      return ModelType.EXTRUDED
    }
    return ModelType.ALIAS
  }

  return ModelType.UNKNOWN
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

export const loadModel = async (modelPath: string): Promise<any> => {
  try {
    if (modelPath.startsWith('minecraft:')) {
      const builtin = BUILTIN_MODELS[modelPath]
      if (builtin) {
        if (builtin.parent) {
          const parentJson = await loadModel(builtin.parent)
          return mergeModels(parentJson, builtin)
        }
        return builtin
      }
    }

    const text = await window.api.readFile(modelPath, 'text')
    const json = JSON.parse(text)

    if (json.parent) {
      const parentRef = json.parent.includes(':') ? json.parent : `minecraft:${json.parent}`
      const parentPath = await resolveModelPath(json.parent, modelPath)
      
      if (parentPath) {
        const parentJson = await loadModel(parentPath)
        return mergeModels(parentJson, json)
      } 
      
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

export const resolveTextureMap = async (modelPath: string, modelJson: any): Promise<Record<string, string>> => {
  const resolvedTextures: Record<string, string> = {}
  
  try {
    const textures = modelJson.textures || {}
    
    // Pass 1: Resolve all direct references
    for (const [key, val] of Object.entries(textures)) {
      if (typeof val === 'string' && !val.startsWith('#')) {
        const path = await resolveTexturePath(modelPath, val)
        if (path) {
          resolvedTextures[key] = path
          resolvedTextures[`#${key}`] = path
        }
      }
    }
    
    // Pass 2: Resolve variables
    let changed = true
    while (changed) {
      changed = false
      for (const [key, val] of Object.entries(textures)) {
        if (typeof val === 'string' && val.startsWith('#')) {
          const targetKey = val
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

export const findAssociatedTexture = async (modelPath: string, modelJson: any): Promise<string | null> => {
  const map = await resolveTextureMap(modelPath, modelJson)
  return map['layer0'] || map['#layer0'] || Object.values(map)[0] || null
}
