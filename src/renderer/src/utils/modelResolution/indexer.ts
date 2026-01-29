import { loadModel, resolveTextureMap } from './loader'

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

export const findAllModelsUsingTexture = async (_texturePath: string): Promise<string[]> => {
  return []
}

export const indexModels = async (rootPath: string): Promise<Record<string, string[]>> => {
  const cache: Record<string, string[]> = {}
  
  const processModelFile = async (file: string) => {
    try {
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
