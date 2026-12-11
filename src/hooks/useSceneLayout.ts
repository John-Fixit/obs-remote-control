import { useCallback, useState } from 'react'
import { loadSceneLayout, saveSceneLayout, type SceneLayout } from '../lib/storage'

/** The scene layout chosen on this phone, remembered between visits. */
export function useSceneLayout() {
  const [layout, setLayoutState] = useState<SceneLayout>(loadSceneLayout)

  const setLayout = useCallback((next: SceneLayout) => {
    setLayoutState(next)
    saveSceneLayout(next)
  }, [])

  return { layout, setLayout }
}
