import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError, type FilmProject, type Scene, type SceneFields } from './api'
import SceneEditor from './SceneEditor'
import './ScenesView.css'

type SceneListState =
  | { status: 'loading'; projectId: string }
  | { status: 'error'; projectId: string; message: string }
  | { status: 'ready'; projectId: string }

const EMPTY_SCENE: SceneFields = {
  title: '',
  description: '',
  location: '',
  timeOfDay: '',
  dialogue: '',
}

function messageFor(failure: unknown): string {
  if (failure instanceof ApiError) return failure.message
  if (failure instanceof Error) return failure.message
  return 'Something went wrong. Please try again.'
}

interface ScenesViewProps {
  project: FilmProject
  onOpenScene: (sceneId: string, projectId: string) => void
}

function ScenesView({ project, onOpenScene }: ScenesViewProps) {
  const [scenes, setScenes] = useState<Scene[]>([])
  const [listState, setListState] = useState<SceneListState>({
    status: 'loading',
    projectId: project.id,
  })
  const [retryCount, setRetryCount] = useState(0)
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null)
  const [fields, setFields] = useState<SceneFields>(EMPTY_SCENE)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null)
  const [deletingSceneId, setDeletingSceneId] = useState<string | null>(null)

  useEffect(() => {
    let isCurrent = true

    api.listScenes(project.id).then((records) => {
      if (!isCurrent) return
      setScenes(records)
      setListState({ status: 'ready', projectId: project.id })
    }).catch((failure: unknown) => {
      if (!isCurrent) return
      setListState({ status: 'error', projectId: project.id, message: messageFor(failure) })
    })

    return () => {
      isCurrent = false
    }
  }, [project.id, retryCount])

  const currentListState: SceneListState = listState.projectId === project.id
    ? listState
    : { status: 'loading', projectId: project.id }

  function retryLoading() {
    setListState({ status: 'loading', projectId: project.id })
    setRetryCount((count) => count + 1)
  }

  function startNewScene() {
    setEditingSceneId(null)
    setFields({ ...EMPTY_SCENE })
    setFormError('')
    setActionError('')
    setEditorOpen(true)
  }

  function startEditing(scene: Scene) {
    setEditingSceneId(scene.id)
    setFields({
      title: scene.title,
      description: scene.description,
      location: scene.location,
      timeOfDay: scene.timeOfDay,
      dialogue: scene.dialogue ?? '',
    })
    setFormError('')
    setActionError('')
    setEditorOpen(true)
  }

  function closeEditor() {
    setEditorOpen(false)
    setEditingSceneId(null)
    setFields({ ...EMPTY_SCENE })
    setFormError('')
  }

  async function saveScene(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const missingField = [
      ['title', 'scene title'],
      ['description', 'description'],
      ['location', 'location'],
      ['timeOfDay', 'time of day'],
    ].find(([key]) => !fields[key as keyof SceneFields]?.trim())

    if (missingField) {
      setFormError(`Enter a ${missingField[1]} to save this scene.`)
      return
    }

    const editableFields: SceneFields = {
      title: fields.title.trim(),
      description: fields.description.trim(),
      location: fields.location.trim(),
      timeOfDay: fields.timeOfDay.trim(),
      ...(fields.dialogue?.trim() ? { dialogue: fields.dialogue.trim() } : {}),
    }

    setIsSaving(true)
    setFormError('')
    try {
      if (editingSceneId) {
        const updated = await api.updateScene(editingSceneId, editableFields)
        setScenes((current) => current.map((scene) => (scene.id === updated.id ? updated : scene)))
      } else {
        const created = await api.createScene(project.id, editableFields)
        setScenes((current) => [...current, created])
      }
      closeEditor()
    } catch (failure) {
      setFormError(messageFor(failure))
    } finally {
      setIsSaving(false)
    }
  }

  async function deleteScene(scene: Scene) {
    setDeletingSceneId(scene.id)
    setActionError('')
    try {
      await api.deleteScene(scene.id)
      setScenes((current) => current.filter((item) => item.id !== scene.id))
      setConfirmingDeleteId(null)
      if (editingSceneId === scene.id) closeEditor()
    } catch (failure) {
      setActionError(messageFor(failure))
    } finally {
      setDeletingSceneId(null)
    }
  }

  return (
    <section className="scenes-section" aria-labelledby="scenes-heading">
      <div className="scenes-heading-row">
        <div>
          <p className="eyebrow">PROJECT CONTENT</p>
          <h2 id="scenes-heading">Scenes</h2>
          <p className="scenes-intro">Build the moments that make up this story.</p>
        </div>
        <button className="button button-primary" type="button" onClick={startNewScene}>
          <span aria-hidden="true">＋</span> New scene
        </button>
      </div>

      {actionError && (
        <div className="notice notice-error" role="alert">
          <span>{actionError}</span>
          <button type="button" className="notice-dismiss" onClick={() => setActionError('')} aria-label="Dismiss message">×</button>
        </div>
      )}

      <div className="scene-management-layout">
        <div className="scene-list-column">
          <div className="scene-list-heading">
            <div>
              <p className="eyebrow">{project.title}</p>
              <h3>Scene list</h3>
            </div>
            {currentListState.status === 'ready' && (
              <span className="item-count">{scenes.length} {scenes.length === 1 ? 'scene' : 'scenes'}</span>
            )}
          </div>

          {currentListState.status === 'loading' && (
            <div className="state-card loading-card" role="status" aria-live="polite">
              <span className="loading-spinner" aria-hidden="true" />
              <div><strong>Loading scenes</strong><p>Reading this project’s saved scenes…</p></div>
            </div>
          )}

          {currentListState.status === 'error' && (
            <div className="state-card error-card" role="alert">
              <span className="state-icon" aria-hidden="true">!</span>
              <div className="state-copy">
                <strong>Scenes couldn’t load</strong>
                <p>{currentListState.message}</p>
                <button className="button button-secondary" type="button" onClick={retryLoading}>Try again</button>
              </div>
            </div>
          )}

          {currentListState.status === 'ready' && scenes.length === 0 && (
            <div className="state-card empty-scenes-card">
              <div className="empty-symbol" aria-hidden="true"><span>✳</span></div>
              <div className="state-copy">
                <strong>This story is ready for its first scene</strong>
                <p>Add a scene with its action and setting. Dialogue is optional.</p>
                <button className="button button-secondary" type="button" onClick={startNewScene}>Create the first scene</button>
              </div>
            </div>
          )}

          {currentListState.status === 'ready' && scenes.length > 0 && (
            <div className="scene-list">
              {scenes.map((scene, index) => (
                <article className="scene-card" key={scene.id}>
                  <div className="scene-card-index">{String(index + 1).padStart(2, '0')}</div>
                  <div className="scene-card-content">
                    <div className="scene-card-title-row">
                      <h4>{scene.title}</h4>
                      <span className="scene-card-id">{scene.id}</span>
                    </div>
                    <p className="scene-card-description">{scene.description}</p>
                    <div className="scene-card-facts">
                      <span>{scene.location}</span>
                      <span>{scene.timeOfDay}</span>
                      {scene.dialogue && <span className="dialogue-indicator">Dialogue saved</span>}
                    </div>
                    <div className="scene-card-actions">
                      <button
                        type="button"
                        className="button button-open"
                        onClick={() => onOpenScene(scene.id, project.id)}
                      >
                        Open storyboard <span aria-hidden="true">↗</span>
                      </button>
                      <button type="button" className="icon-button" onClick={() => startEditing(scene)} aria-label={`Edit ${scene.title}`}>Edit</button>
                      <button
                        type="button"
                        className="icon-button icon-button-danger"
                        onClick={() => {
                          setConfirmingDeleteId(scene.id)
                          setActionError('')
                        }}
                        aria-label={`Delete ${scene.title}`}
                      >Delete</button>
                    </div>
                  </div>

                  {confirmingDeleteId === scene.id && (
                    <div className="scene-delete-confirm" role="group" aria-label={`Confirm deleting ${scene.title}`}>
                      <span>Delete this scene and its saved shots?</span>
                      <button type="button" className="confirm-delete-button" onClick={() => void deleteScene(scene)} disabled={deletingSceneId !== null}>
                        {deletingSceneId === scene.id ? 'Deleting…' : 'Delete'}
                      </button>
                      <button type="button" className="cancel-delete-button" onClick={() => setConfirmingDeleteId(null)} disabled={deletingSceneId !== null}>Cancel</button>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="scene-editor-column" aria-label="Scene editor">
          {editorOpen ? (
            <SceneEditor
              editing={editingSceneId !== null}
              fields={fields}
              saving={isSaving}
              error={formError}
              onChange={(nextFields) => {
                setFields(nextFields)
                setFormError('')
              }}
              onSubmit={(event) => void saveScene(event)}
              onCancel={closeEditor}
            />
          ) : (
            <div className="scene-editor-prompt">
              <div className="scene-prompt-mark" aria-hidden="true">✳</div>
              <p className="eyebrow">A MOMENT IN THE STORY</p>
              <h3>Give each scene a place and a purpose.</h3>
              <p>Save the action, setting and time of day. Add dialogue when it helps the scene come alive.</p>
              <button className="button button-primary" type="button" onClick={startNewScene}>Create a scene <span aria-hidden="true">→</span></button>
            </div>
          )}
        </aside>
      </div>
    </section>
  )
}

export default ScenesView
