import { useEffect, useState, type FormEvent } from 'react'
import { api, ApiError, type FilmProject, type FilmProjectFields } from './api'
import ScenesView from './ScenesView'

type LoadState = 'loading' | 'ready' | 'error'

const EMPTY_FIELDS: FilmProjectFields = {
  title: '',
  genre: '',
  synopsis: '',
}

function messageFor(failure: unknown): string {
  if (failure instanceof ApiError) return failure.message
  if (failure instanceof Error) return failure.message
  return 'Something went wrong. Please try again.'
}

interface ProjectsViewProps {
  onOpenScene: (sceneId: string, projectId: string) => void
}

function ProjectsView({ onOpenScene }: ProjectsViewProps) {
  const [projects, setProjects] = useState<FilmProject[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [loadError, setLoadError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null)
  const [fields, setFields] = useState<FilmProjectFields>(EMPTY_FIELDS)
  const [formError, setFormError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [openProject, setOpenProject] = useState<FilmProject | null>(null)
  const [openingProjectId, setOpeningProjectId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null)
  const [deletingProjectId, setDeletingProjectId] = useState<string | null>(null)

  useEffect(() => {
    let isCurrent = true

    api.listProjects().then((records) => {
      if (!isCurrent) return
      setProjects(records)
      setLoadError('')
      setLoadState('ready')
    }).catch((failure: unknown) => {
      if (!isCurrent) return
      setLoadError(messageFor(failure))
      setLoadState('error')
    })

    return () => {
      isCurrent = false
    }
  }, [retryCount])

  function retryLoading() {
    setLoadError('')
    setLoadState('loading')
    setRetryCount((count) => count + 1)
  }

  function startNewProject() {
    setEditingProjectId(null)
    setFields({ ...EMPTY_FIELDS })
    setFormError('')
    setActionError('')
    setFormOpen(true)
  }

  function startEditing(project: FilmProject) {
    setOpenProject(null)
    setEditingProjectId(project.id)
    setFields({
      title: project.title,
      genre: project.genre,
      synopsis: project.synopsis,
    })
    setFormError('')
    setActionError('')
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
    setEditingProjectId(null)
    setFields({ ...EMPTY_FIELDS })
    setFormError('')
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!fields.title.trim()) {
      setFormError('A project title is required. Enter a title to continue.')
      return
    }

    setIsSaving(true)
    setFormError('')
    const editableFields = {
      title: fields.title.trim(),
      genre: fields.genre.trim(),
      synopsis: fields.synopsis.trim(),
    }

    try {
      if (editingProjectId) {
        const saved = await api.updateProject(editingProjectId, editableFields)
        setProjects((current) => current.map((project) => (
          project.id === saved.id ? saved : project
        )))
      } else {
        const created = await api.createProject(editableFields)
        setProjects((current) => [...current, created])
      }
      closeForm()
    } catch (failure) {
      setFormError(messageFor(failure))
    } finally {
      setIsSaving(false)
    }
  }

  async function openProjectDetails(project: FilmProject) {
    setOpeningProjectId(project.id)
    setActionError('')
    try {
      const saved = await api.getProject(project.id)
      setOpenProject(saved)
    } catch (failure) {
      setActionError(messageFor(failure))
    } finally {
      setOpeningProjectId(null)
    }
  }

  async function deleteProject(project: FilmProject) {
    setDeletingProjectId(project.id)
    setActionError('')
    try {
      await api.deleteProject(project.id)
      setProjects((current) => current.filter((item) => item.id !== project.id))
      setConfirmingDeleteId(null)
      if (openProject?.id === project.id) setOpenProject(null)
    } catch (failure) {
      setActionError(messageFor(failure))
    } finally {
      setDeletingProjectId(null)
    }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="FrameByFrame home">
          <span className="brand-mark" aria-hidden="true">F<span>·</span>F</span>
          <span className="brand-name">FrameByFrame</span>
        </a>
        <div className="workspace-label"><span aria-hidden="true" />Story workspace</div>
      </header>

      {openProject ? (
        <ProjectDetails
          project={openProject}
          onBack={() => setOpenProject(null)}
          onEdit={() => startEditing(openProject)}
          onOpenScene={onOpenScene}
        />
      ) : (
        <section className="projects-page">
          <div className="page-heading">
            <div>
              <p className="eyebrow">STORY DEVELOPMENT / PROJECTS</p>
              <h1>Your projects</h1>
              <p className="page-description">A home for every film idea, from first notes to final frame.</p>
            </div>
            <button className="button button-primary heading-action" type="button" onClick={startNewProject}>
              <span aria-hidden="true">＋</span> New project
            </button>
          </div>

          {actionError && (
            <div className="notice notice-error" role="alert">
              <span>{actionError}</span>
              <button type="button" className="notice-dismiss" onClick={() => setActionError('')} aria-label="Dismiss message">×</button>
            </div>
          )}

          <div className="projects-layout">
            <section className="project-list-panel" aria-labelledby="project-list-heading">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">LIBRARY</p>
                  <h2 id="project-list-heading">All projects</h2>
                </div>
                {loadState === 'ready' && (
                  <span className="item-count">{projects.length} {projects.length === 1 ? 'project' : 'projects'}</span>
                )}
              </div>

              {loadState === 'loading' && (
                <div className="state-card loading-card" role="status" aria-live="polite">
                  <span className="loading-spinner" aria-hidden="true" />
                  <div><strong>Loading your projects</strong><p>Connecting to your story library…</p></div>
                </div>
              )}

              {loadState === 'error' && (
                <div className="state-card error-card" role="alert">
                  <span className="state-icon" aria-hidden="true">!</span>
                  <div className="state-copy">
                    <strong>Your projects couldn’t load</strong>
                    <p>{loadError}</p>
                    <button className="button button-secondary" type="button" onClick={retryLoading}>
                      Try again
                    </button>
                  </div>
                </div>
              )}

              {loadState === 'ready' && projects.length === 0 && (
                <div className="state-card empty-card">
                  <div className="empty-symbol" aria-hidden="true"><span>✳</span></div>
                  <div className="state-copy">
                    <strong>Your next story starts here</strong>
                    <p>Create a project to gather its scenes and storyboard in one place.</p>
                    <button className="button button-secondary" type="button" onClick={startNewProject}>Create your first project</button>
                  </div>
                </div>
              )}

              {loadState === 'ready' && projects.length > 0 && (
                <div className="project-grid">
                  {projects.map((project, index) => (
                    <article className="project-card" key={project.id}>
                      <div className="project-card-topline">
                        <span className="project-number">{String(index + 1).padStart(2, '0')}</span>
                        <span className="project-id">{project.id}</span>
                      </div>
                      <h3>{project.title}</h3>
                      <span className="genre-tag">{project.genre || 'Genre not set'}</span>
                      <p className="project-synopsis">{project.synopsis || 'No synopsis yet.'}</p>
                      <div className="project-card-footer">
                        <button
                          type="button"
                          className="button button-open"
                          onClick={() => void openProjectDetails(project)}
                          disabled={openingProjectId !== null}
                        >
                          {openingProjectId === project.id ? 'Opening…' : 'Open project'}
                          <span aria-hidden="true">↗</span>
                        </button>
                        <div className="card-tools">
                          <button type="button" className="icon-button" onClick={() => startEditing(project)} aria-label={`Edit ${project.title}`} title="Edit project">Edit</button>
                          <button
                            type="button"
                            className="icon-button icon-button-danger"
                            onClick={() => {
                              setConfirmingDeleteId(project.id)
                              setActionError('')
                            }}
                            aria-label={`Delete ${project.title}`}
                            title="Delete project"
                          >Delete</button>
                        </div>
                      </div>

                      {confirmingDeleteId === project.id && (
                        <div className="delete-confirm" role="group" aria-label={`Confirm deleting ${project.title}`}>
                          <span>Delete this project and its scenes?</span>
                          <button type="button" className="confirm-delete-button" onClick={() => void deleteProject(project)} disabled={deletingProjectId !== null}>
                            {deletingProjectId === project.id ? 'Deleting…' : 'Delete'}
                          </button>
                          <button type="button" className="cancel-delete-button" onClick={() => setConfirmingDeleteId(null)} disabled={deletingProjectId !== null}>Cancel</button>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <aside className="editor-column" aria-label="Project editor">
              {formOpen ? (
                <ProjectForm
                  editing={editingProjectId !== null}
                  fields={fields}
                  error={formError}
                  saving={isSaving}
                  onChange={(nextFields) => {
                    setFields(nextFields)
                    setFormError('')
                  }}
                  onSubmit={(event) => void saveProject(event)}
                  onCancel={closeForm}
                />
              ) : (
                <div className="editor-prompt">
                  <div className="prompt-art" aria-hidden="true">
                    <span className="prompt-orbit orbit-one" />
                    <span className="prompt-orbit orbit-two" />
                    <span className="prompt-star">✳</span>
                  </div>
                  <p className="eyebrow">MAKE ROOM FOR AN IDEA</p>
                  <h2>Every great film begins with a story.</h2>
                  <p>Start with a title, a genre, and a few words about the world you want to build.</p>
                  <button className="button button-primary prompt-action" type="button" onClick={startNewProject}>Create a project <span aria-hidden="true">→</span></button>
                </div>
              )}
            </aside>
          </div>
        </section>
      )}

      <footer className="page-footer">
        <span>FRAMEBYFRAME</span>
        <span>One frame at a time.</span>
      </footer>
    </main>
  )
}

interface ProjectFormProps {
  editing: boolean
  fields: FilmProjectFields
  error: string
  saving: boolean
  onChange: (fields: FilmProjectFields) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onCancel: () => void
}

function ProjectForm({ editing, fields, error, saving, onChange, onSubmit, onCancel }: ProjectFormProps) {
  return (
    <section className="project-form-card" aria-labelledby="project-form-heading">
      <div className="form-heading">
        <div>
          <p className="eyebrow">{editing ? 'REFINE THE STORY' : 'START SOMETHING NEW'}</p>
          <h2 id="project-form-heading">{editing ? 'Edit project' : 'New project'}</h2>
        </div>
        <button type="button" className="form-close" onClick={onCancel} aria-label="Close project form" disabled={saving}>×</button>
      </div>
      <form onSubmit={onSubmit} noValidate>
        <label className="field-label" htmlFor="project-title">Project title <span aria-hidden="true">*</span></label>
        <input
          id="project-title"
          name="title"
          type="text"
          autoComplete="off"
          placeholder="e.g. The Last Summer"
          value={fields.title}
          onChange={(event) => onChange({ ...fields, title: event.target.value })}
          aria-required="true"
          aria-invalid={Boolean(error && !fields.title.trim())}
          aria-describedby={error ? 'project-form-message' : undefined}
          disabled={saving}
        />

        <label className="field-label" htmlFor="project-genre">Genre <span className="optional-label">Optional</span></label>
        <input
          id="project-genre"
          name="genre"
          type="text"
          placeholder="e.g. Drama, thriller, comedy"
          value={fields.genre}
          onChange={(event) => onChange({ ...fields, genre: event.target.value })}
          disabled={saving}
        />

        <label className="field-label" htmlFor="project-synopsis">Synopsis <span className="optional-label">Optional</span></label>
        <textarea
          id="project-synopsis"
          name="synopsis"
          rows={5}
          placeholder="What is this film about?"
          value={fields.synopsis}
          onChange={(event) => onChange({ ...fields, synopsis: event.target.value })}
          disabled={saving}
        />

        {error && <p id="project-form-message" className="form-message" role="alert">{error}</p>}

        <div className="form-actions">
          <button type="button" className="button button-quiet" onClick={onCancel} disabled={saving}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </form>
      <p className="form-footnote"><span aria-hidden="true">✳</span> You can edit these details any time.</p>
    </section>
  )
}

interface ProjectDetailsProps {
  project: FilmProject
  onBack: () => void
  onEdit: () => void
  onOpenScene: (sceneId: string, projectId: string) => void
}

function ProjectDetails({ project, onBack, onEdit, onOpenScene }: ProjectDetailsProps) {
  return (
    <section className="project-details-page">
      <button type="button" className="back-link" onClick={onBack}><span aria-hidden="true">←</span> All projects</button>
      <div className="detail-hero">
        <div className="detail-cover" aria-hidden="true">
          <span className="cover-ring cover-ring-one" />
          <span className="cover-ring cover-ring-two" />
          <span className="cover-initials">{project.title.trim().slice(0, 1).toUpperCase() || 'F'}</span>
          <span className="cover-caption">A FILM PROJECT</span>
        </div>
        <div className="detail-copy">
          <p className="eyebrow">PROJECT / {project.id}</p>
          <h1>{project.title}</h1>
          <span className="genre-tag detail-genre">{project.genre || 'Genre not set'}</span>
          <p className="detail-synopsis">{project.synopsis || 'No synopsis has been added yet.'}</p>
          <button type="button" className="button button-primary" onClick={onEdit}>Edit project details</button>
        </div>
      </div>
      <div className="detail-note">
        <span className="detail-note-icon" aria-hidden="true">✳</span>
        <div><strong>Project opened</strong><p>These details were loaded from your saved project.</p></div>
      </div>
      <ScenesView key={project.id} project={project} onOpenScene={onOpenScene} />
    </section>
  )
}

export default ProjectsView
