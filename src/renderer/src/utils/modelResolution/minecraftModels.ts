export const BUILTIN_MODELS: Record<string, any> = {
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
