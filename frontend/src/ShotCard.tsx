import type { Shot } from './api'

interface ShotCardProps {
  shot: Shot
}

function ShotCard({ shot }: ShotCardProps) {
  const hasFrameDescription = Boolean(shot.frameDescription?.trim())

  return (
    <article className="shot-card" aria-labelledby={`shot-title-${shot.id}`}>
      <header className="shot-card-header">
        <span className="shot-number">{String(shot.shotNumber).padStart(2, '0')}</span>
        <span className="shot-id">{shot.id}</span>
      </header>

      <div className="shot-card-body">
        <div className="shot-plan">
          <p className="eyebrow">ACTION</p>
          <h3 id={`shot-title-${shot.id}`}>{shot.description}</h3>
          <dl className="camera-fields">
            <div><dt>SIZE</dt><dd>{shot.shotSize}</dd></div>
            <div><dt>ANGLE</dt><dd>{shot.cameraAngle}</dd></div>
            <div><dt>MOVEMENT</dt><dd>{shot.cameraMovement}</dd></div>
          </dl>

          <section className="frame-description" aria-label={`Frame description for shot ${shot.shotNumber}`}>
            <div className="frame-description-heading">
              <p className="eyebrow">FRAME DESCRIPTION</p>
              {hasFrameDescription && shot.imageUrl === null && <span className="image-pending-tag">AWAITING IMAGE</span>}
            </div>
            {hasFrameDescription
              ? <p className="frame-description-text">{shot.frameDescription}</p>
              : <p className="frame-description-placeholder">A frame description hasn’t been written yet.</p>}
          </section>
        </div>

        <div className="shot-illustration">
          {shot.imageUrl ? (
            <img src={shot.imageUrl} alt={`Illustration for shot ${shot.shotNumber}`} loading="lazy" />
          ) : (
            <div className="image-placeholder" role="img" aria-label={hasFrameDescription ? 'Illustration not generated yet' : 'No illustration available'}>
              <span className="placeholder-frame" aria-hidden="true"><span>✳</span></span>
              <p>{hasFrameDescription ? 'Illustration pending' : 'No illustration yet'}</p>
            </div>
          )}
        </div>
      </div>
    </article>
  )
}

export default ShotCard
