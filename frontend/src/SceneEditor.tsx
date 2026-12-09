import { useState, type FormEvent } from 'react'
import type { Scene, SceneFields } from './api'

interface SceneEditorProps {
  scene: Scene | null
  onSave: (fields: SceneFields) => Promise<Scene>
  onCancel: () => void
}

interface SceneDraft {
  title: string
  description: string
  location: string
  timeOfDay: string
  dialogue: string
}

function draftFromScene(scene: Scene | null): SceneDraft {
  return {
    title: scene?.title ?? '',
    description: scene?.description ?? '',
    location: scene?.location ?? '',
    timeOfDay: scene?.timeOfDay ?? '',
    dialogue: scene?.dialogue ?? '',
  }
}

function messageFor(failure: unknown): string {
  if (failure instanceof Error) return failure.message
  return 'Could not save this scene. Please try again.'
}

function SceneEditor({ scene, onSave, onCancel }: SceneEditorProps) {
  const [draft, setDraft] = useState<SceneDraft>(() => draftFromScene(scene))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onSave({ ...draft, dialogue: draft.dialogue })
      if (!scene) setDraft(draftFromScene(null))
    } catch (failure) {
      setError(messageFor(failure))
    } finally {
      setSaving(false)
    }
  }

  return (
    <aside className="panel editor-panel" aria-labelledby="scene-editor-heading">
      <div className="editor-panel-heading">
        <div>
          <p className="eyebrow">SCENE NOTES</p>
          <h2 id="scene-editor-heading">{scene ? 'Edit scene' : 'New scene'}</h2>
          <p>Describe the moment before planning its camera shots.</p>
        </div>
        {scene && <button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button>}
      </div>
      <form onSubmit={submit}>
        <div className="form-fields">
          <label className="form-field">Scene title
            <input required autoComplete="off" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
          </label>
          <label className="form-field">What happens?
            <textarea required rows={4} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="Write the action and emotional beat of the scene." />
            <small>The saved scene description is used to create its shot breakdown.</small>
          </label>
          <div className="form-fields form-fields-two">
            <label className="form-field">Location
              <input required value={draft.location} onChange={(event) => setDraft({ ...draft, location: event.target.value })} placeholder="e.g. Study" />
            </label>
            <label className="form-field">Time of day
              <input required value={draft.timeOfDay} onChange={(event) => setDraft({ ...draft, timeOfDay: event.target.value })} placeholder="e.g. Evening" />
            </label>
          </div>
          <label className="form-field">Dialogue <span className="optional-label">Optional</span>
            <textarea rows={3} value={draft.dialogue} onChange={(event) => setDraft({ ...draft, dialogue: event.target.value })} placeholder="Add spoken lines or leave this blank." />
          </label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="editor-actions">
          <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : scene ? 'Save scene' : 'Create scene'}</button>
          {scene && <button className="button button-secondary" type="button" disabled={saving} onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </aside>
  )
}

export default SceneEditor
