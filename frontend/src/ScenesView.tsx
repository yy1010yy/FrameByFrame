import { useEffect, useState } from 'react'
import { api, type FilmProject, type Scene, type SceneFields } from './api'
import SceneEditor from './SceneEditor'

interface ScenesViewProps {
  projectId: string
  onBack: () => void
  onOpenScene: (sceneId: string, projectId: string) => void
}

type ViewState =
  | { status: 'loading'; projectId: string }
  | { status: 'error'; projectId: string; message: string }
  | { status: 'ready'; projectId: string; project: FilmProject; scenes: Scene[] }

function messageFor(failure: unknown): string {
  if (failure instanceof Error) return failure.message
  return 'Something went wrong. Please try again.'
}

function ScenesView({ projectId, onBack, onOpenScene }: ScenesViewProps) {
  const [retryCount, setRetryCount] = useState(0)
  const [viewState, setViewState] = useState<ViewState>({ status: 'loading', projectId })
  const [editingScene, setEditingScene] = useState<Scene | null>(null)
  const [editorRevision, setEditorRevision] = useState(0)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    Promise.all([api.getProject(projectId), api.listScenes(projectId)]).then(([project, scenes]) => {
      if (!current) return
      setViewState({ status: 'ready', projectId, project, scenes })
    }).catch((failure: unknown) => {
      if (!current) return
      setViewState({ status: 'error', projectId, message: messageFor(failure) })
    })
    return () => { current = false }
  }, [projectId, retryCount])

  const currentState: ViewState = viewState.projectId === projectId
    ? viewState
    : { status: 'loading', projectId }

  function startNewScene() {
    setEditingScene(null)
    setEditorRevision((revision) => revision + 1)
    setActionError(null)
  }

  function retryLoading() {
    setViewState({ status: 'loading', projectId })
    setRetryCount((count) => count + 1)
  }

  function startEditScene(scene: Scene) {
    setEditingScene(scene)
    setEditorRevision((revision) => revision + 1)
    setActionError(null)
  }

  async function saveScene(fields: SceneFields): Promise<Scene> {
    const saved = editingScene
      ? await api.updateScene(editingScene.id, fields)
      : await api.createScene(projectId, fields)
    setViewState((previous) => previous.status === 'ready' && previous.projectId === projectId
      ? {
        ...previous,
        scenes: editingScene
          ? previous.scenes.map((scene) => scene.id === saved.id ? saved : scene)
          : [...previous.scenes, saved],
      }
      : previous)
    setEditingScene(null)
    setEditorRevision((revision) => revision + 1)
    setActionError(null)
    return saved
  }

  async function deleteScene(sceneId: string) {
    setDeletingId(sceneId)
    setActionError(null)
    try {
      await api.deleteScene(sceneId)
      setViewState((previous) => previous.status === 'ready' && previous.projectId === projectId
        ? { ...previous, scenes: previous.scenes.filter((scene) => scene.id !== sceneId) }
        : previous)
      if (editingScene?.id === sceneId) startNewScene()
      setConfirmDeleteId(null)
    } catch (failure) {
      setActionError(messageFor(failure))
      setConfirmDeleteId(null)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="scenes-view">
      <button className="back-link" type="button" onClick={onBack}><span aria-hidden="true">←</span> All projects</button>

      {currentState.status === 'loading' && (
        <div className="storyboard-state" role="status"><span className="loading-spinner" aria-hidden="true" /><div><strong>Opening project</strong><p>Loading saved scenes…</p></div></div>
      )}
      {currentState.status === 'error' && (
        <div className="storyboard-state" role="alert"><span className="state-icon" aria-hidden="true">!</span><div><strong>This project couldn’t be opened</strong><p>{currentState.message}</p><button className="button button-secondary" type="button" onClick={retryLoading}>Try again</button></div></div>
      )}
      {currentState.status === 'ready' && (
        <>
          <div className="page-heading">
            <div>
              <p className="eyebrow">{currentState.project.genre || 'FILM PROJECT'}</p>
              <h1>{currentState.project.title}</h1>
              <p>{currentState.project.synopsis || 'Add scenes to start shaping your storyboard.'}</p>
            </div>
            <button className="button button-primary" type="button" onClick={startNewScene}>＋ New scene</button>
          </div>

          <div className="scenes-layout">
            <section className="panel" aria-labelledby="scenes-heading">
              <div className="panel-heading">
                <div><p className="eyebrow">SCENE LIST</p><h2 id="scenes-heading">Scenes</h2></div>
                <span className="panel-count" aria-label={`${currentState.scenes.length} scenes`}>{currentState.scenes.length}</span>
              </div>
              {currentState.scenes.length === 0 ? (
                <div className="empty-state"><span className="empty-symbol" aria-hidden="true">✳</span><p className="eyebrow">FIRST SCENE</p><h3>Set the first moment.</h3><p>Write what happens, where it takes place and when.</p></div>
              ) : (
                <div className="scene-list">
                  {currentState.scenes.map((scene, index) => (
                    <article className="scene-row" key={scene.id}>
                      <span className="scene-number">{String(index + 1).padStart(2, '0')}</span>
                      <div className="scene-row-copy"><h3>{scene.title}</h3><p>{scene.description}</p></div>
                      <div className="scene-row-actions">
                        {confirmDeleteId === scene.id ? (
                          <>
                            <button className="button button-danger" type="button" disabled={deletingId === scene.id} onClick={() => void deleteScene(scene.id)}>{deletingId === scene.id ? 'Deleting…' : 'Confirm delete'}</button>
                            <button className="button button-quiet" type="button" disabled={deletingId === scene.id} onClick={() => setConfirmDeleteId(null)}>Keep</button>
                          </>
                        ) : (
                          <>
                            <button className="button button-primary" type="button" onClick={() => onOpenScene(scene.id, projectId)}>Open storyboard</button>
                            <button className="button button-quiet" type="button" onClick={() => startEditScene(scene)}>Edit</button>
                            <button className="button button-quiet" type="button" onClick={() => setConfirmDeleteId(scene.id)}>Delete</button>
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
              {actionError && <p className="form-error" role="alert">{actionError}</p>}
            </section>

            <SceneEditor key={`${editingScene?.id ?? 'new'}-${editorRevision}`} scene={editingScene} onSave={saveScene} onCancel={startNewScene} />
          </div>
        </>
      )}
    </section>
  )
}

export default ScenesView
