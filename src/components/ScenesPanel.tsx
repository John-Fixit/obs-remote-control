import { useState } from 'react'
import { useSceneLayout } from '../hooks/useSceneLayout'
import { useScenes } from '../hooks/useScenes'
import { useStuckTransition, type TBarAction } from '../hooks/useStuckTransition'
import { ConfirmDialog, type ConfirmRequest } from './ConfirmDialog'
import { ErrorMessage } from './ErrorMessage'
import { SceneMonitors } from './SceneMonitors'
import { SceneButton, type SceneRole } from './SceneButton'
import { SceneLayoutSwitch } from './SceneLayoutSwitch'
import { SourcesSheet } from './SourcesSheet'
import { StuckTransitionWarning } from './StuckTransitionWarning'
import { TransitionBar } from './TransitionBar'

const SKELETON_COUNT = 6

const LIST_STYLES = {
  grid: { list: 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4', skeleton: 'h-28' },
  compact: { list: 'grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4', skeleton: 'h-16' },
  list: { list: 'flex flex-col gap-2 sm:max-w-3xl', skeleton: 'h-16' },
} as const

// Both change what Live shows, so both ask first.
const TBAR_QUESTIONS: Record<TBarAction, ConfirmRequest> = {
  finish: {
    title: 'Finish the transition?',
    message: 'The scene being transitioned to goes fully live, as if the slider on the laptop were pushed all the way.',
    confirmLabel: 'Finish transition',
  },
  undo: {
    title: 'Undo the transition?',
    message: 'Live goes back to the scene that was live before the slider was moved.',
    confirmLabel: 'Undo transition',
  },
}

interface ScenesPanelProps {
  /** True while reconnecting: the last known scenes stay visible but cannot be tapped. */
  disabled: boolean
}

export function ScenesPanel({ disabled }: ScenesPanelProps) {
  const { snapshot, loadError, pendingScene, isTransitioning, actionError, selectScene, transition, retry, dismissActionError } =
    useScenes()

  const { layout, setLayout } = useSceneLayout()
  const listStyles = LIST_STYLES[layout]
  const studioMode = snapshot?.studioMode ?? false
  const stuckTransition = useStuckTransition(studioMode, disabled)
  const [confirmingTBar, setConfirmingTBar] = useState<TBarAction | null>(null)
  const [sourcesScene, setSourcesScene] = useState<string | null>(null)
  // Close it for good if the scene is renamed or removed on the laptop, so it cannot pop up again later.
  if (sourcesScene !== null && snapshot && !snapshot.scenes.includes(sourcesScene)) setSourcesScene(null)
  // The question only applies while the slider is still stuck.
  const tBarQuestion = confirmingTBar && stuckTransition.isStuck ? TBAR_QUESTIONS[confirmingTBar] : null

  function roleOf(name: string): SceneRole {
    if (name === snapshot?.programScene) return 'program'
    if (studioMode && name === snapshot?.previewScene) return 'preview'
    return null
  }

  return (
    <section aria-labelledby="scenes-title" className="mt-6 sm:mt-8">
      <div className="flex items-center justify-between gap-4">
        <h1 id="scenes-title" className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Scenes
        </h1>
        <SceneLayoutSwitch layout={layout} onChange={setLayout} />
      </div>
      {snapshot && (
        <p className="mt-2 text-sm text-ink-300">
          {studioMode ? (
            <>
              <span className="font-semibold text-preview-400">Studio Mode</span> · tap to preview, then transition
            </>
          ) : (
            'Tap a scene to put it live'
          )}
        </p>
      )}

      {!snapshot && loadError && (
        <div className="mt-6 space-y-4">
          <ErrorMessage notice={loadError} />
          <button
            type="button"
            onClick={retry}
            className="h-16 w-full rounded-2xl border border-ink-700 text-lg font-medium text-ink-100 outline-none hover:bg-ink-900 focus-visible:ring-4 focus-visible:ring-signal-400/30"
          >
            Try again
          </button>
        </div>
      )}

      {!snapshot && !loadError && (
        <ul aria-label="Loading scenes" aria-busy="true" className={`mt-6 ${listStyles.list}`}>
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <li key={index} className={`${listStyles.skeleton} rounded-2xl bg-ink-900 motion-safe:animate-pulse`} />
          ))}
        </ul>
      )}

      {snapshot && snapshot.scenes.length === 0 && (
        <p className="mt-6 rounded-2xl border border-dashed border-ink-700 p-6 text-center text-ink-300">
          There are no scenes in OBS yet. Add one on the laptop and it will appear here.
        </p>
      )}

      {snapshot && snapshot.scenes.length > 0 && (
        <SceneMonitors
          previewScene={snapshot.previewScene}
          programScene={snapshot.programScene}
          studioMode={studioMode}
          paused={disabled}
        />
      )}

      {snapshot && snapshot.scenes.length > 0 && (
        <ul className={`mt-6 ${listStyles.list}`}>
          {snapshot.scenes.map((name) => (
            <li key={name}>
              <SceneButton
                name={name}
                role={roleOf(name)}
                layout={layout}
                isPending={pendingScene === name}
                disabled={disabled}
                onSelect={selectScene}
                onShowSources={setSourcesScene}
              />
            </li>
          ))}
        </ul>
      )}

      {/* Pinned below the grid so an error appearing never moves a scene under someone's finger. */}
      {snapshot && (actionError || studioMode) && (
        <div className="sticky bottom-0 -mx-5 mt-6 space-y-4 border-t border-ink-800 bg-ink-950/85 px-5 pt-4 pb-[max(env(safe-area-inset-bottom),1rem)] backdrop-blur-lg sm:-mx-8 sm:px-8">
          {actionError && <ErrorMessage notice={actionError} onDismiss={dismissActionError} />}
          {studioMode && stuckTransition.isStuck && (
            <StuckTransitionWarning
              pendingAction={stuckTransition.pendingAction}
              error={stuckTransition.error}
              disabled={disabled}
              onRequest={setConfirmingTBar}
              onDismissError={stuckTransition.dismissError}
            />
          )}
          {studioMode && (
            <TransitionBar
              previewScene={snapshot.previewScene}
              programScene={snapshot.programScene}
              isTransitioning={isTransitioning}
              disabled={disabled || stuckTransition.isStuck}
              onTransition={transition}
            />
          )}
        </div>
      )}

      {sourcesScene !== null && (
        <SourcesSheet
          key={sourcesScene}
          sceneName={sourcesScene}
          role={roleOf(sourcesScene)}
          disabled={disabled}
          onClose={() => setSourcesScene(null)}
        />
      )}

      <ConfirmDialog
        request={tBarQuestion}
        onConfirm={() => {
          // Re-read the scenes afterwards: OBS may not send a scene-change event for a slider-driven transition.
          if (confirmingTBar) void stuckTransition.resolve(confirmingTBar).then(retry)
          setConfirmingTBar(null)
        }}
        onCancel={() => setConfirmingTBar(null)}
      />
    </section>
  )
}
