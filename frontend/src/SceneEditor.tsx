import type { FormEvent } from 'react'
import type { SceneFields } from './api'

interface SceneEditorProps {
  editing: boolean
  fields: SceneFields
  saving: boolean
  error: string
  onChange: (fields: SceneFields) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}

function SceneEditor({ editing, fields, saving, error, onChange, onSubmit, onCancel }: SceneEditorProps) {
  return (
    <section className="scene-editor-card" aria-labelledby="scene-editor-heading">
      <div className="scene-editor-title-row">
        <div>
          <p className="eyebrow">{editing ? 'REFINE THIS MOMENT' : 'ADD TO THE STORY'}</p>
          <h3 id="scene-editor-heading">{editing ? 'Edit scene' : 'New scene'}</h3>
        </div>
        <button type="button" className="form-close" onClick={onCancel} aria-label="Close scene editor" disabled={saving}>×</button>
      </div>

      <form onSubmit={onSubmit} noValidate>
        <label className="field-label" htmlFor="scene-title">Scene title <span aria-hidden="true">*</span></label>
        <input
          id="scene-title"
          name="title"
          type="text"
          placeholder="e.g. The letter arrives"
          value={fields.title}
          onChange={(event) => onChange({ ...fields, title: event.target.value })}
          aria-required="true"
          aria-describedby={error ? 'scene-form-message' : undefined}
          disabled={saving}
        />

        <label className="field-label" htmlFor="scene-description">Description <span aria-hidden="true">*</span></label>
        <textarea
          id="scene-description"
          name="description"
          rows={4}
          placeholder="What happens in this scene?"
          value={fields.description}
          onChange={(event) => onChange({ ...fields, description: event.target.value })}
          aria-required="true"
          disabled={saving}
        />

        <div className="scene-editor-two-fields">
          <div>
            <label className="field-label" htmlFor="scene-location">Location <span aria-hidden="true">*</span></label>
            <input
              id="scene-location"
              name="location"
              type="text"
              placeholder="e.g. Study"
              value={fields.location}
              onChange={(event) => onChange({ ...fields, location: event.target.value })}
              aria-required="true"
              disabled={saving}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="scene-time">Time of day <span aria-hidden="true">*</span></label>
            <input
              id="scene-time"
              name="timeOfDay"
              type="text"
              placeholder="e.g. Dusk"
              value={fields.timeOfDay}
              onChange={(event) => onChange({ ...fields, timeOfDay: event.target.value })}
              aria-required="true"
              disabled={saving}
            />
          </div>
        </div>

        <label className="field-label" htmlFor="scene-dialogue">Dialogue <span className="optional-label">Optional</span></label>
        <textarea
          id="scene-dialogue"
          name="dialogue"
          rows={3}
          placeholder="Add dialogue or leave this blank"
          value={fields.dialogue ?? ''}
          onChange={(event) => onChange({ ...fields, dialogue: event.target.value })}
          disabled={saving}
        />

        {error && <p id="scene-form-message" className="form-message" role="alert">{error}</p>}

        <div className="form-actions">
          <button type="button" className="button button-quiet" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Save scene'}
          </button>
        </div>
      </form>
      <p className="form-footnote"><span aria-hidden="true">✳</span> The scene remains editable after saving.</p>
    </section>
  )
}

export default SceneEditor
