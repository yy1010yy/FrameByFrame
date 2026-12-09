import { useState, type FormEvent } from 'react'
import type { Shot, ShotChanges } from './api'

interface ShotCardProps {
  shot: Shot
  onUpdate: (shotId: string, changes: ShotChanges) => Promise<void>
  onDelete: (shotId: string) => Promise<void>
  onGenerateDescription: (shotId: string) => Promise<void>
  onGenerateImage: (shotId: string) => Promise<void>
  onEditingChange: (shotId: string, editing: boolean) => void
  contextAvailable: boolean
  descriptionStatus: 'idle' | 'loading' | 'error'
  descriptionError: string | null
  imageStatus: 'idle' | 'loading' | 'error'
  imageError: string | null
  imageRevision: number
  batchRunning: boolean
}

interface ShotDraft {
  description: string
  shotSize: string
  cameraAngle: string
  cameraMovement: string
  frameDescription: string
}

function draftFromShot(shot: Shot): ShotDraft {
  return {
    description: shot.description,
    shotSize: shot.shotSize,
    cameraAngle: shot.cameraAngle,
    cameraMovement: shot.cameraMovement,
    frameDescription: shot.frameDescription ?? '',
  }
}

function imageSourceForRevision(imageUrl: string, revision: number): string {
  if (revision === 0) return imageUrl
  return `${imageUrl}${imageUrl.includes('?') ? '&' : '?'}_refresh=${revision}`
}

function ShotCard({
  shot,
  onUpdate,
  onDelete,
  onGenerateDescription,
  onGenerateImage,
  onEditingChange,
  contextAvailable,
  descriptionStatus,
  descriptionError,
  imageStatus,
  imageError,
  imageRevision,
  batchRunning,
}: ShotCardProps) {
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [draft, setDraft] = useState<ShotDraft>(() => draftFromShot(shot))
  const [imageFailureKey, setImageFailureKey] = useState<string | null>(null)
  const hasFrameDescription = Boolean(shot.frameDescription?.trim())
  const imageKey = `${shot.imageUrl ?? ''}:${imageRevision}`
  const imageFailed = imageFailureKey === imageKey
  const imageSource = shot.imageUrl ? imageSourceForRevision(shot.imageUrl, imageRevision) : null

  function startEditing() {
    setDraft(draftFromShot(shot))
    setError(null)
    setEditing(true)
    onEditingChange(shot.id, true)
  }

  function cancelEditing() {
    setDraft(draftFromShot(shot))
    setError(null)
    setEditing(false)
    onEditingChange(shot.id, false)
  }

  async function saveChanges(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await onUpdate(shot.id, draft)
      setEditing(false)
      onEditingChange(shot.id, false)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save this shot. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteShot() {
    setDeleting(true)
    setError(null)
    try {
      await onDelete(shot.id)
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not delete this shot. Please try again.')
      setDeleting(false)
      setConfirmingDelete(false)
    }
  }

  return (
    <article className="shot-card" aria-label={`Shot ${shot.shotNumber}: ${shot.description}`}>
      <header className="shot-card-header">
        <span className="shot-number">{String(shot.shotNumber).padStart(2, '0')}</span>
        <span className="shot-id">{shot.id}</span>
        {!editing && !confirmingDelete && (
          <div className="shot-card-tools">
            <button className="button button-quiet" type="button" disabled={batchRunning || descriptionStatus === 'loading' || imageStatus === 'loading'} onClick={startEditing}>Edit shot</button>
            <button className="button button-quiet" type="button" disabled={batchRunning || descriptionStatus === 'loading' || imageStatus === 'loading'} onClick={() => { setError(null); setConfirmingDelete(true) }}>Delete</button>
          </div>
        )}
      </header>

      <div className="shot-card-body">
        <div className="shot-plan">
          {editing ? (
            <form className="shot-edit-form" onSubmit={saveChanges}>
              <label>Action
                <textarea required rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} />
              </label>
              <div className="shot-edit-camera-fields">
                <label>Shot size<input required value={draft.shotSize} onChange={(event) => setDraft({ ...draft, shotSize: event.target.value })} /></label>
                <label>Camera angle<input required value={draft.cameraAngle} onChange={(event) => setDraft({ ...draft, cameraAngle: event.target.value })} /></label>
                <label>Camera movement<input required value={draft.cameraMovement} onChange={(event) => setDraft({ ...draft, cameraMovement: event.target.value })} /></label>
              </div>
              <label>Frame description
                <textarea rows={4} value={draft.frameDescription} onChange={(event) => setDraft({ ...draft, frameDescription: event.target.value })} placeholder="Describe what the camera sees in this frame." />
              </label>
              <div className="shot-edit-actions">
                <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
                <button className="button button-secondary" type="button" disabled={saving} onClick={cancelEditing}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <p className="eyebrow">ACTION</p>
              <h3>{shot.description}</h3>
              <dl className="camera-fields">
                <div><dt>SIZE</dt><dd>{shot.shotSize}</dd></div>
                <div><dt>ANGLE</dt><dd>{shot.cameraAngle}</dd></div>
                <div><dt>MOVEMENT</dt><dd>{shot.cameraMovement}</dd></div>
              </dl>
            </>
          )}

          {!editing && (
            <section className="frame-description" aria-label={`Frame description for shot ${shot.shotNumber}`}>
              <div className="frame-description-heading">
                <p className="eyebrow">FRAME DESCRIPTION</p>
                {hasFrameDescription && shot.imageUrl === null && <span className="image-pending-tag">AWAITING IMAGE</span>}
              </div>
              {hasFrameDescription
                ? <p className="frame-description-text">{shot.frameDescription}</p>
                : <p className="frame-description-placeholder">A frame description hasn’t been written yet.</p>}
              {contextAvailable && !hasFrameDescription && (
                <div className="shot-description-actions">
                  {descriptionError && <p className="shot-description-error" role="alert">{descriptionError}</p>}
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={descriptionStatus === 'loading' || batchRunning}
                    aria-busy={descriptionStatus === 'loading'}
                    onClick={() => void onGenerateDescription(shot.id)}
                  >
                    {descriptionStatus === 'loading' ? 'Writing description…' : descriptionStatus === 'error' ? 'Retry description' : 'Generate description'}
                  </button>
                </div>
              )}
            </section>
          )}
        </div>

        <div className="shot-illustration">
          <div className="shot-image-preview">
            {imageSource && !imageFailed ? (
              <img key={imageKey} src={imageSource} alt={`Illustration for shot ${shot.shotNumber}`} loading="lazy" onError={() => setImageFailureKey(imageKey)} />
            ) : (
              <div className="image-placeholder" role="img" aria-label={imageFailed ? 'Saved illustration could not be loaded' : hasFrameDescription ? 'Illustration not generated yet' : 'No illustration available'}>
                <span className="placeholder-frame" aria-hidden="true"><span>✳</span></span>
                <p>{imageFailed ? 'Saved illustration unavailable' : hasFrameDescription ? 'Illustration pending' : 'No illustration yet'}</p>
              </div>
            )}
          </div>
          {!editing ? (
            <div className="shot-image-actions">
              <div className="shot-image-feedback">
                {imageStatus === 'loading' && <p className="shot-image-progress" role="status">Generating this frame…</p>}
                {imageError && <p className="shot-image-error" role="alert">{imageError}</p>}
                {!hasFrameDescription && <p className="shot-image-hint">Save a frame description before generating an illustration.</p>}
              </div>
              {hasFrameDescription && (
                <button
                  className="button button-secondary"
                  type="button"
                  disabled={imageStatus === 'loading'}
                  aria-busy={imageStatus === 'loading'}
                  onClick={() => void onGenerateImage(shot.id)}
                >
                  {imageStatus === 'loading' ? 'Generating…' : imageStatus === 'error' ? 'Retry image' : shot.imageUrl ? 'Regenerate image' : 'Generate image'}
                </button>
              )}
            </div>
          ) : (
            <div className="shot-image-actions"><p className="shot-image-hint">Save or cancel this edit before requesting an illustration.</p></div>
          )}
        </div>
      </div>

      {error && <p className="shot-action-error" role="alert">{error}</p>}
      {confirmingDelete && !editing && (
        <div className="shot-delete-confirm" role="group" aria-label={`Confirm deleting shot ${shot.shotNumber}`}>
          <span>Delete this shot? Later shots will be renumbered.</span>
          <button className="button button-danger" type="button" onClick={() => void deleteShot()} disabled={deleting || batchRunning || descriptionStatus === 'loading' || imageStatus === 'loading'}>{deleting ? 'Deleting…' : 'Delete shot'}</button>
          <button className="button button-quiet" type="button" onClick={() => setConfirmingDelete(false)} disabled={deleting || batchRunning || descriptionStatus === 'loading' || imageStatus === 'loading'}>Keep shot</button>
        </div>
      )}
    </article>
  )
}

export default ShotCard
