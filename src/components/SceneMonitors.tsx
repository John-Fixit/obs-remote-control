import { useSceneThumbnails } from '../hooks/useSceneThumbnails'
import type { ThumbnailKind } from '../lib/storage'
import { SceneThumbnail } from './SceneThumbnail'

interface SceneMonitorsProps {
  previewScene: string | null
  programScene: string | null
  studioMode: boolean
  paused: boolean
}

/** Preview and Live pictures side by side, as in OBS Studio Mode. Without Studio Mode there is only Live. */
export function SceneMonitors({ previewScene, programScene, studioMode, paused }: SceneMonitorsProps) {
  const scenes = { preview: studioMode ? previewScene : null, program: programScene }
  const { settings, setShown, frames, errorFor } = useSceneThumbnails(scenes, paused)
  const kinds: ThumbnailKind[] = studioMode ? ['preview', 'program'] : ['program']

  return (
    <div className={`mt-6 grid items-start gap-3 ${studioMode ? 'grid-cols-2 sm:max-w-3xl' : 'sm:max-w-xl'}`}>
      {kinds.map((kind) => (
        <SceneThumbnail
          key={kind}
          kind={kind}
          sceneName={scenes[kind]}
          shown={settings[kind]}
          onShownChange={setShown}
          frame={frames[kind]}
          error={errorFor(kind)}
          paused={paused}
        />
      ))}
    </div>
  )
}
