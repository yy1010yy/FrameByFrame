import { useEffect, useRef, useState } from 'react'
import { api, type Scene, type Shot, type ShotChanges } from './api'
import ShotCard from './ShotCard'

interface StoryboardWorkspaceProps {
  sceneId: string
  projectId: string | null
  onBack: (projectId: string | null) => void
}

type WorkspaceState =
  | { status: 'loading'; sceneId: string }
  | { status: 'error'; sceneId: string; message: string }
  | { status: 'ready'; sceneId: string; scene: Scene; shots: Shot[] }

type BreakdownState = { status: 'loading' } | { status: 'error'; message: string } | null
type ContextOperation = { status: 'loading' } | { status: 'error'; message: string } | null
type DescriptionOperation = { status: 'loading' } | { status: 'error'; message: string }
type ImageOperation =
  | { status: 'loading'; revision: number }
  | { status: 'error'; message: string; revision: number }
  | { status: 'idle'; revision: number }
type DescriptionBatch =
  | { status: 'loading'; total: number; completed: number; failures: number }
  | { status: 'complete'; total: number; completed: number; failures: number }
  | null
type ExportOperation =
  | { sceneId: string; status: 'loading' }
  | { sceneId: string; status: 'success'; reportPath: string }
  | { sceneId: string; status: 'error'; message: string }
  | null

function orderShots(shots: Shot[]): Shot[] {
  return [...shots].sort((first, second) => first.shotNumber - second.shotNumber)
}

function messageFor(failure: unknown): string {
  if (failure instanceof Error) return failure.message
  return 'Something went wrong. Please try again.'
}

function StoryboardWorkspace({ sceneId, projectId, onBack }: StoryboardWorkspaceProps) {
  const [retryCount, setRetryCount] = useState(0)
  const [state, setState] = useState<WorkspaceState>({ status: 'loading', sceneId })
  const [breakdown, setBreakdown] = useState<BreakdownState>(null)
  const [operationError, setOperationError] = useState<string | null>(null)
  const [contextOperation, setContextOperation] = useState<ContextOperation>(null)
  const [descriptionOperations, setDescriptionOperations] = useState<Record<string, DescriptionOperation>>({})
  const [imageOperations, setImageOperations] = useState<Record<string, ImageOperation>>({})
  const [descriptionBatch, setDescriptionBatch] = useState<DescriptionBatch>(null)
  const [exportOperation, setExportOperation] = useState<ExportOperation>(null)
  const [editingShotIds, setEditingShotIds] = useState<string[]>([])
  const descriptionBatchId = useRef(0)

  useEffect(() => {
    let current = true
    Promise.all([api.getScene(sceneId), api.listShots(sceneId)]).then(([scene, shots]) => {
      if (!current) return
      setState({ status: 'ready', sceneId, scene, shots: orderShots(shots) })
    }).catch((failure: unknown) => {
      if (!current) return
      setState({ status: 'error', sceneId, message: messageFor(failure) })
    })
    return () => { current = false }
  }, [sceneId, retryCount])

  useEffect(() => () => {
    descriptionBatchId.current += 1
  }, [])

  const currentState: WorkspaceState = state.sceneId === sceneId
    ? state
    : { status: 'loading', sceneId }

  function retryLoading() {
    setState({ status: 'loading', sceneId })
    setOperationError(null)
    setRetryCount((count) => count + 1)
  }

  async function exportScene(requestedSceneId: string) {
    setExportOperation({ sceneId: requestedSceneId, status: 'loading' })
    try {
      const result = await api.exportScene(requestedSceneId)
      if (!result.reportPath?.trim()) {
        throw new Error('The server exported the scene but did not return a report path.')
      }
      setExportOperation({
        sceneId: requestedSceneId,
        status: 'success',
        reportPath: result.reportPath,
      })
    } catch (failure) {
      setExportOperation({
        sceneId: requestedSceneId,
        status: 'error',
        message: messageFor(failure),
      })
    }
  }

  async function requestBreakdown(requestedSceneId: string) {
    setBreakdown({ status: 'loading' })
    setOperationError(null)
    try {
      const shots = orderShots(await api.generateBreakdown(requestedSceneId))
      if (shots.length === 0) throw new Error('The server saved no shots for this breakdown. Please try again.')
      setState((previous) => previous.status === 'ready' && previous.sceneId === requestedSceneId
        ? { ...previous, shots }
        : previous)
      setBreakdown(null)
    } catch (failure) {
      setBreakdown({ status: 'error', message: messageFor(failure) })
      // A response can be interrupted after Java has committed the plan. Reload
      // so a retry cannot accidentally replace or hide saved shots.
      try {
        const shots = orderShots(await api.listShots(requestedSceneId))
        setState((previous) => previous.status === 'ready' && previous.sceneId === requestedSceneId
          ? { ...previous, shots }
          : previous)
      } catch {
        // Keep the original breakdown failure beside the still-loaded scene.
      }
    }
  }

  async function saveShot(shotId: string, changes: ShotChanges): Promise<void> {
    const hadDescriptionFailure = descriptionOperations[shotId]?.status === 'error'
    const updated = await api.updateShot(shotId, changes)
    setState((previous) => previous.status === 'ready' && previous.sceneId === sceneId
      ? { ...previous, shots: previous.shots.map((shot) => shot.id === shotId ? updated : shot) }
      : previous)
    setImageOperations((previous) => {
      if (previous[shotId]?.status !== 'error') return previous
      return { ...previous, [shotId]: { status: 'idle', revision: previous[shotId].revision } }
    })
    if (updated.frameDescription?.trim()) {
      setDescriptionOperations((previous) => {
        const next = { ...previous }
        delete next[shotId]
        return next
      })
      if (hadDescriptionFailure) {
        setDescriptionBatch((previous) => previous?.status === 'complete'
          ? { ...previous, failures: Math.max(0, previous.failures - 1) }
          : previous)
      }
    }
  }

  async function requestImage(shotId: string): Promise<void> {
    const currentScene = state.status === 'ready' && state.sceneId === sceneId ? state : null
    const currentShot = currentScene?.shots.find((shot) => shot.id === shotId)
    if (!currentScene || !currentShot?.frameDescription?.trim()) return

    const previousOperation = imageOperations[shotId]
    if (previousOperation?.status === 'loading') return
    const previousRevision = previousOperation?.revision ?? 0
    setImageOperations((previous) => ({
      ...previous,
      [shotId]: { status: 'loading', revision: previousRevision },
    }))

    try {
      const updatedShot = await api.generateShotImage(shotId)
      if (!updatedShot.imageUrl) {
        throw new Error('The server did not return a saved image. Please retry this shot.')
      }
      setState((previous) => previous.status === 'ready' && previous.sceneId === sceneId
        ? { ...previous, shots: previous.shots.map((shot) => shot.id === shotId ? updatedShot : shot) }
        : previous)
      setImageOperations((previous) => ({
        ...previous,
        [shotId]: { status: 'idle', revision: previousRevision + 1 },
      }))
    } catch (failure) {
      // Keep the last successful shot record and image visible when regeneration fails.
      setImageOperations((previous) => ({
        ...previous,
        [shotId]: { status: 'error', message: messageFor(failure), revision: previousRevision },
      }))
    }
  }

  async function deleteShot(shotId: string): Promise<void> {
    const hadDescriptionFailure = descriptionOperations[shotId]?.status === 'error'
    await api.deleteShot(shotId)
    setDescriptionOperations((previous) => {
      const next = { ...previous }
      delete next[shotId]
      return next
    })
    setImageOperations((previous) => {
      const next = { ...previous }
      delete next[shotId]
      return next
    })
    if (hadDescriptionFailure) {
      setDescriptionBatch((previous) => previous?.status === 'complete'
        ? { ...previous, failures: Math.max(0, previous.failures - 1) }
        : previous)
    }
    setState((previous) => previous.status === 'ready' && previous.sceneId === sceneId
      ? { ...previous, shots: orderShots(previous.shots.filter((shot) => shot.id !== shotId)) }
      : previous)
    try {
      const freshShots = orderShots(await api.listShots(sceneId))
      setState((previous) => previous.status === 'ready' && previous.sceneId === sceneId
        ? { ...previous, shots: freshShots }
        : previous)
      setOperationError(null)
    } catch (failure) {
      setOperationError(`The shot was deleted, but numbering could not be refreshed. ${messageFor(failure)}`)
    }
  }

  function setShotEditing(shotId: string, editing: boolean) {
    setEditingShotIds((previous) => editing
      ? previous.includes(shotId) ? previous : [...previous, shotId]
      : previous.filter((id) => id !== shotId))
  }

  async function requestContext(requestedSceneId: string) {
    setContextOperation({ status: 'loading' })
    try {
      const updatedScene = await api.generateSceneContext(requestedSceneId)
      setState((previous) => previous.status === 'ready' && previous.sceneId === requestedSceneId
        ? { ...previous, scene: updatedScene }
        : previous)
      setContextOperation(updatedScene.visualContext?.trim() ? null : {
        status: 'error',
        message: 'The server did not return saved shared context. Please try again.',
      })
    } catch (failure) {
      setContextOperation({ status: 'error', message: messageFor(failure) })
      // If Java saved context before the response was interrupted, show it and
      // avoid asking for another generation on resume.
      try {
        const latestScene = await api.getScene(requestedSceneId)
        if (latestScene.visualContext?.trim()) {
          setState((previous) => previous.status === 'ready' && previous.sceneId === requestedSceneId
            ? { ...previous, scene: latestScene }
            : previous)
          setContextOperation(null)
        }
      } catch {
        // Keep the original operation error with the already loaded scene.
      }
    }
  }

  async function requestDescription(shotId: string): Promise<boolean> {
    const currentScene = state.status === 'ready' && state.sceneId === sceneId ? state : null
    const currentShot = currentScene?.shots.find((shot) => shot.id === shotId)
    if (!currentScene || !currentShot) return false
    if (currentShot.frameDescription?.trim()) return true
    if (!currentScene.scene.visualContext?.trim()) return false
    if (descriptionOperations[shotId]?.status === 'loading') return false

    const hadDescriptionFailure = descriptionOperations[shotId]?.status === 'error'
    setDescriptionOperations((previous) => ({ ...previous, [shotId]: { status: 'loading' } }))
    try {
      const updatedShot = await api.generateShotDescription(shotId)
      setState((previous) => previous.status === 'ready' && previous.sceneId === sceneId
        ? { ...previous, shots: previous.shots.map((shot) => shot.id === shotId ? updatedShot : shot) }
        : previous)
      if (!updatedShot.frameDescription?.trim()) {
        setDescriptionOperations((previous) => ({
          ...previous,
          [shotId]: { status: 'error', message: 'The server saved an empty description. Please retry or enter the text yourself.' },
        }))
        return false
      }
      setDescriptionOperations((previous) => {
        const next = { ...previous }
        delete next[shotId]
        return next
      })
      if (hadDescriptionFailure) {
        setDescriptionBatch((previous) => previous?.status === 'complete'
          ? { ...previous, failures: Math.max(0, previous.failures - 1) }
          : previous)
      }
      return true
    } catch (failure) {
      setDescriptionOperations((previous) => ({
        ...previous,
        [shotId]: { status: 'error', message: messageFor(failure) },
      }))
      return false
    }
  }

  async function generateMissingDescriptions() {
    if (state.status !== 'ready' || state.sceneId !== sceneId || editingShotIds.length > 0) return
    const missingShots = state.shots.filter((shot) => !shot.frameDescription?.trim()
      && descriptionOperations[shot.id]?.status !== 'loading')
    if (missingShots.length === 0 || !state.scene.visualContext?.trim()) return

    const currentBatchId = ++descriptionBatchId.current
    let completed = 0
    let failures = 0
    setDescriptionBatch({ status: 'loading', total: missingShots.length, completed, failures })

    for (const shot of missingShots) {
      if (currentBatchId !== descriptionBatchId.current) return
      const saved = await requestDescription(shot.id)
      if (currentBatchId !== descriptionBatchId.current) return
      completed += 1
      if (!saved) failures += 1
      setDescriptionBatch({ status: 'loading', total: missingShots.length, completed, failures })
    }

    setDescriptionBatch({ status: 'complete', total: missingShots.length, completed, failures })
  }

  const contextAvailable = currentState.status === 'ready' && Boolean(currentState.scene.visualContext?.trim())
  const missingDescriptionCount = currentState.status === 'ready'
    ? currentState.shots.filter((shot) => !shot.frameDescription?.trim()).length
    : 0
  const batchRunning = descriptionBatch?.status === 'loading'
  const currentExport = currentState.status === 'ready' && exportOperation?.sceneId === currentState.scene.id
    ? exportOperation
    : null
  const exportRunning = currentExport?.status === 'loading'

  return (
    <section className="storyboard-view">
      <button className="back-link" type="button" onClick={() => onBack(currentState.status === 'ready' ? currentState.scene.projectId : projectId)}><span aria-hidden="true">←</span> Back to scenes</button>

      {currentState.status === 'loading' && (
        <div className="storyboard-state" role="status"><span className="loading-spinner" aria-hidden="true" /><div><strong>Opening your storyboard</strong><p>Loading the saved scene and shot sequence…</p></div></div>
      )}
      {currentState.status === 'error' && (
        <div className="storyboard-state" role="alert"><span className="state-icon" aria-hidden="true">!</span><div><strong>This scene couldn’t be loaded</strong><p>{currentState.message}</p><button className="button button-secondary" type="button" onClick={retryLoading}>Try again</button></div></div>
      )}
      {currentState.status === 'ready' && (
        <>
          <div className="storyboard-heading">
            <div>
              <p className="eyebrow">SCENE / {currentState.scene.id}</p>
              <h1>{currentState.scene.title}</h1>
              <p className="storyboard-subtitle">Review the written scene, then shape the camera plan one shot at a time.</p>
            </div>
            <div className="storyboard-heading-actions">
              <div className="shot-count"><strong>{currentState.shots.length}</strong><span>{currentState.shots.length === 1 ? 'shot' : 'shots'}</span></div>
              <button
                className="button button-secondary"
                type="button"
                disabled={exportRunning || editingShotIds.length > 0}
                aria-busy={exportRunning}
                onClick={() => void exportScene(currentState.scene.id)}
              >
                {exportRunning ? 'Exporting scene…' : currentExport?.status === 'error' ? 'Retry export' : currentExport?.status === 'success' ? 'Export again' : 'Export scene'}
              </button>
            </div>
          </div>

          {editingShotIds.length > 0 && <p className="export-hint">Save or cancel the open shot edit before exporting.</p>}
          {currentExport?.status === 'success' && (
            <p className="export-feedback" role="status">
              Scene report saved at <code>{currentExport.reportPath}</code>
            </p>
          )}
          {currentExport?.status === 'error' && <p className="export-error" role="alert">Export failed: {currentExport.message}</p>}

          <section className="scene-summary" aria-labelledby="scene-summary-heading">
            <div className="scene-summary-header">
              <div><p className="eyebrow">SCENE NOTES</p><h2 id="scene-summary-heading">The moment</h2></div>
              <div className="scene-facts"><span><small>LOCATION</small>{currentState.scene.location}</span><span><small>TIME</small>{currentState.scene.timeOfDay}</span></div>
            </div>
            <p className="scene-description">{currentState.scene.description}</p>
            {currentState.scene.dialogue && <div className="scene-dialogue"><span>Dialogue</span><p>{currentState.scene.dialogue}</p></div>}
          </section>

          <section className="context-review" aria-labelledby="context-review-heading">
            <div className="context-review-heading">
              <div><p className="eyebrow">CONTINUITY NOTES</p><h2 id="context-review-heading">Shared visual context</h2></div>
              {contextAvailable && <span className="saved-tag">SAVED</span>}
            </div>
            {contextAvailable ? (
              <p className="context-text">{currentState.scene.visualContext}</p>
            ) : (
              <div className="context-empty">
                <p>{currentState.shots.length > 0
                  ? 'Create a shared visual reference for character appearance, setting, lighting and style before describing individual frames.'
                  : 'Create a camera plan before generating the shared visual context.'}</p>
                {currentState.shots.length > 0 && (
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={contextOperation?.status === 'loading' || editingShotIds.length > 0}
                    aria-busy={contextOperation?.status === 'loading'}
                    onClick={() => void requestContext(currentState.scene.id)}
                  >
                    {contextOperation?.status === 'loading' ? 'Creating context…' : contextOperation?.status === 'error' ? 'Retry context' : 'Generate shared context'}
                  </button>
                )}
                {editingShotIds.length > 0 && <small>Save or cancel the open shot edit before generating context.</small>}
              </div>
            )}
            {contextOperation?.status === 'error' && <p className="context-error" role="alert">{contextOperation.message}</p>}
          </section>

          <section className="shot-review" aria-labelledby="shot-review-heading">
            <div className="shot-review-heading">
              <div><p className="eyebrow">STORYBOARD</p><h2 id="shot-review-heading">Shot sequence</h2></div>
              {currentState.shots.length > 0 && <span className="sequence-label">SAVED IN SCENE ORDER</span>}
            </div>

            {operationError && <p className="form-error" role="alert">{operationError} <button className="inline-retry" type="button" onClick={() => setRetryCount((count) => count + 1)}>Reload sequence</button></p>}

            {currentState.shots.length > 0 && contextAvailable && (
              <div className="description-batch-controls">
                <div>
                  <p className="eyebrow">FRAME DESCRIPTIONS</p>
                  {batchRunning ? (
                    <p className="description-batch-status" role="status">Writing {descriptionBatch.completed} of {descriptionBatch.total} missing descriptions{descriptionBatch.failures > 0 ? ` · ${descriptionBatch.failures} failed` : ''}.</p>
                  ) : descriptionBatch?.status === 'complete' && descriptionBatch.failures > 0 ? (
                    <p className="description-batch-status" role="status">{descriptionBatch.completed - descriptionBatch.failures} saved; {descriptionBatch.failures} need a retry. Successful descriptions are kept.</p>
                  ) : missingDescriptionCount > 0 ? (
                    <p className="description-batch-status">{missingDescriptionCount} shot{missingDescriptionCount === 1 ? '' : 's'} still need a description. Saved text is left alone.</p>
                  ) : (
                    <p className="description-batch-status">Every shot has a saved frame description.</p>
                  )}
                </div>
                <button
                  className="button button-primary"
                  type="button"
                  disabled={batchRunning || missingDescriptionCount === 0 || editingShotIds.length > 0}
                  aria-busy={batchRunning}
                  onClick={() => void generateMissingDescriptions()}
                >
                  {batchRunning ? 'Generating descriptions…' : descriptionBatch?.status === 'complete' && descriptionBatch.failures > 0 ? 'Retry missing descriptions' : 'Generate missing descriptions'}
                </button>
                {editingShotIds.length > 0 && <small className="description-batch-hint">Save or cancel the open shot edit before starting a batch.</small>}
              </div>
            )}

            {currentState.shots.length === 0 ? (
              <div className="empty-storyboard">
                <span className="empty-symbol" aria-hidden="true">✳</span>
                <p className="eyebrow">NO SHOTS YET</p>
                <h2>Start with a camera plan.</h2>
                <p>Ask Java to break the saved scene into shots, then review each action and camera choice.</p>
                {breakdown?.status === 'loading' && <p className="breakdown-progress" role="status">Creating the camera plan. Your written scene stays available while this runs.</p>}
                {breakdown?.status === 'error' && <p className="breakdown-error" role="alert">{breakdown.message} Your written scene is still available above.</p>}
                <button className="button button-primary" type="button" disabled={breakdown?.status === 'loading'} aria-busy={breakdown?.status === 'loading'} onClick={() => void requestBreakdown(currentState.scene.id)}>
                  {breakdown?.status === 'error' ? 'Try breakdown again' : 'Break down this scene'} <span aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              <div className="shot-list">
                {currentState.shots.map((shot) => {
                  const descriptionOperation = descriptionOperations[shot.id]
                  const imageOperation = imageOperations[shot.id]
                  return (
                    <ShotCard
                      key={shot.id}
                      shot={shot}
                      onUpdate={saveShot}
                      onDelete={deleteShot}
                      onGenerateDescription={async (shotId) => { await requestDescription(shotId) }}
                      onGenerateImage={requestImage}
                      onEditingChange={setShotEditing}
                      contextAvailable={contextAvailable}
                      descriptionStatus={descriptionOperation?.status ?? 'idle'}
                      descriptionError={descriptionOperation?.status === 'error' ? descriptionOperation.message : null}
                      imageStatus={imageOperation?.status ?? 'idle'}
                      imageError={imageOperation?.status === 'error' ? imageOperation.message : null}
                      imageRevision={imageOperation?.revision ?? 0}
                      batchRunning={Boolean(batchRunning)}
                    />
                  )
                })}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  )
}

export default StoryboardWorkspace
