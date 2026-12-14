export interface SceneSource {
  /** Unique within the scene. Names are not: the same source can be in a scene twice. */
  id: number
  name: string
  visible: boolean
  kind: 'source' | 'group' | 'scene'
}

interface SceneItemEntry {
  sceneItemId: number
  sceneItemIndex: number
  sceneItemEnabled: boolean
  sourceName: string
  sourceType?: unknown
  isGroup?: unknown
}

function isSceneItemEntry(value: unknown): value is SceneItemEntry {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Record<string, unknown>
  return (
    typeof entry.sceneItemId === 'number' &&
    typeof entry.sceneItemIndex === 'number' &&
    typeof entry.sceneItemEnabled === 'boolean' &&
    typeof entry.sourceName === 'string'
  )
}

function kindOf({ isGroup, sourceType }: SceneItemEntry): SceneSource['kind'] {
  if (isGroup === true) return 'group'
  return sourceType === 'OBS_SOURCE_TYPE_SCENE' ? 'scene' : 'source'
}

/**
 * Sources in the same order as the OBS Sources dock, top layer first.
 * GetSceneItemList gives the bottom layer index 0, so sort descending.
 */
export function toSceneSources(sceneItems: unknown[]): SceneSource[] {
  return sceneItems
    .filter(isSceneItemEntry)
    .sort((a, b) => b.sceneItemIndex - a.sceneItemIndex)
    .map((item) => ({ id: item.sceneItemId, name: item.sourceName, visible: item.sceneItemEnabled, kind: kindOf(item) }))
}
