interface SceneEntry {
  sceneName: string
  sceneIndex: number
}

function isSceneEntry(value: unknown): value is SceneEntry {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return typeof entry.sceneName === 'string' && typeof entry.sceneIndex === 'number'
}

/**
 * Scene names in the same order as the OBS Scenes dock, top first.
 * GetSceneList gives the top scene the highest sceneIndex, so sort descending.
 */
export function toSceneNames(scenes: unknown[]): string[] {
  return scenes
    .filter(isSceneEntry)
    .sort((a, b) => b.sceneIndex - a.sceneIndex)
    .map((scene) => scene.sceneName)
}
