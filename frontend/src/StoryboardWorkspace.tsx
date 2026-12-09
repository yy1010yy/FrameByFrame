import { useEffect, useState } from 'react'
import { api, ApiError, type Scene, type Shot } from './api'
import ShotCard from './ShotCard'
import './StoryboardWorkspace.css'

type WorkspaceState =
  | { status: 'loading'; sceneId: string }
  | { status: 'error'; sceneId: string; message: string }
  | { status: 'ready'; sceneId: string; scene: Scene; shots: Shot[] }

interface StoryboardWorkspaceProps {
  /** Stable ID of the scene selected by the project or scene navigation. */
  sceneId: string
  /** Returns to the caller's scene list. */
  onBack: () => void
  /** Lets the camera-plan review step connect its breakdown request. */
  onRequestBreakdown?: (sceneId: string) => void
}

function messageFor(failure: unknown): string {
  if (failure instanceof ApiError) return failure.message
  if (failure instanceof Error) return failure.message
  return 'Something went wrong. Please try again.'
}

function StoryboardWorkspace({ sceneId, onBack, onRequestBreakdown }: StoryboardWorkspaceProps) {
  const [retryCount, setRetryCount] = useState(0)
  const [breakdownNotice, setBreakdownNotice] = useState<{ sceneId: string; message: string } | null>(null)
  const [workspaceState, setWorkspaceState] = useState<WorkspaceState>({
    status: 'loading',
    sceneId,
  })

  useEffect(() => {
    let isCurrent = true

    Promise.all([api.getScene(sceneId), api.listShots(sceneId)]).then(([scene, shots]) => {
      if (!isCurrent) return
      setWorkspaceState({ status: 'ready', sceneId, scene, shots })
    }).catch((failure: unknown) => {
      if (!isCurrent) return
      setWorkspaceState({ status: 'error', sceneId, message: messageFor(failure) })
    })

    return () => {
      isCurrent = false
    }
  }, [sceneId, retryCount])

  // When the parent changes scenes, never show the previous scene while the
  // new scene's paired requests are still in flight.
  const currentState: WorkspaceState = workspaceState.sceneId === sceneId
    ? workspaceState
    : { status: 'loading', sceneId }

  function retryLoading() {
    setWorkspaceState({ status: 'loading', sceneId })
    setRetryCount((count) => count + 1)
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand brand-button" type="button" onClick={onBack} aria-label="Back to scenes">
          <span className="brand-mark" aria-hidden="true">F<span>·</span>F</span>
          <span className="brand-name">FrameByFrame</span>
        </button>
        <div className="workspace-label"><span aria-hidden="true" />Storyboard workspace</div>
      </header>

      <section className="storyboard-page">
        <button type="button" className="back-link" onClick={onBack}><span aria-hidden="true">←</span> Back to scenes</button>

        {currentState.status === 'loading' && (
          <div className="storyboard-state loading-card" role="status" aria-live="polite">
            <span className="loading-spinner" aria-hidden="true" />
            <div><strong>Opening your storyboard</strong><p>Loading the scene and its saved shots…</p></div>
          </div>
        )}

        {currentState.status === 'error' && (
          <div className="storyboard-state error-card" role="alert">
            <span className="state-icon" aria-hidden="true">!</span>
            <div className="state-copy">
              <strong>This scene couldn’t be loaded</strong>
              <p>{currentState.message}</p>
              <button className="button button-secondary" type="button" onClick={retryLoading}>Try again</button>
            </div>
          </div>
        )}

        {currentState.status === 'ready' && (
          <>
            <div className="storyboard-heading">
              <div>
                <p className="eyebrow">SCENE / {currentState.scene.id}</p>
                <h1>{currentState.scene.title}</h1>
                <p className="storyboard-subtitle">Review the scene and continue from its saved camera plan.</p>
              </div>
              <div className="shot-count"><strong>{currentState.shots.length}</strong><span>{currentState.shots.length === 1 ? 'shot' : 'shots'}</span></div>
            </div>

            <section className="scene-summary" aria-labelledby="scene-summary-heading">
              <div className="scene-summary-header">
                <div>
                  <p className="eyebrow">SCENE NOTES</p>
                  <h2 id="scene-summary-heading">The moment</h2>
                </div>
                <div className="scene-facts">
                  <span><small>LOCATION</small>{currentState.scene.location}</span>
                  <span><small>TIME</small>{currentState.scene.timeOfDay}</span>
                </div>
              </div>
              <p className="scene-description">{currentState.scene.description}</p>
              {currentState.scene.dialogue && (
                <div className="scene-dialogue"><span>Dialogue</span><p>{currentState.scene.dialogue}</p></div>
              )}
            </section>

            <section className="shot-review" aria-labelledby="shot-review-heading">
              <div className="shot-review-heading">
                <div>
                  <p className="eyebrow">STORYBOARD</p>
                  <h2 id="shot-review-heading">Shot sequence</h2>
                </div>
                {currentState.shots.length > 0 && <span className="sequence-label">IN SCENE ORDER</span>}
              </div>

              {currentState.shots.length === 0 ? (
                <div className="empty-storyboard">
                  <div className="empty-symbol" aria-hidden="true"><span>✳</span></div>
                  <p className="eyebrow">NO SHOTS YET</p>
                  <h2>Start with a camera plan.</h2>
                  <p>Break this scene into a sequence of shots, then review the action and camera choices.</p>
                  {breakdownNotice?.sceneId === currentState.scene.id && <p className="breakdown-note" role="status">{breakdownNotice.message}</p>}
                  <button className="button button-primary" type="button" onClick={() => {
                    if (onRequestBreakdown) {
                      onRequestBreakdown(currentState.scene.id)
                    } else {
                      setBreakdownNotice({
                        sceneId: currentState.scene.id,
                        message: 'This scene is saved and ready for a camera breakdown.',
                      })
                    }
                  }}>
                    Break down this scene <span aria-hidden="true">→</span>
                  </button>
                </div>
              ) : (
                <div className="shot-list">
                  {currentState.shots.map((shot) => <ShotCard key={shot.id} shot={shot} />)}
                </div>
              )}
            </section>
          </>
        )}
      </section>

      <footer className="page-footer">
        <span>FRAMEBYFRAME</span>
        <span>One frame at a time.</span>
      </footer>
    </main>
  )
}

export default StoryboardWorkspace
