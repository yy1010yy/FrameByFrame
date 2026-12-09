import { useEffect, useState, type FormEvent } from 'react'
import { api, type FilmProject, type FilmProjectFields } from './api'

interface ProjectsViewProps {
  onOpenProject: (projectId: string) => void
}

type ProjectDraft = FilmProjectFields

const blankDraft: ProjectDraft = { title: '', genre: '', synopsis: '' }

function messageFor(failure: unknown): string {
  if (failure instanceof Error) return failure.message
  return 'Something went wrong. Please try again.'
}

function ProjectsView({ onOpenProject }: ProjectsViewProps) {
  const [projects, setProjects] = useState<FilmProject[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState<ProjectDraft>(blankDraft)
  const [formError, setFormError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    let current = true
    api.listProjects().then((result) => {
      if (!current) return
      setProjects(result)
      setLoading(false)
    }).catch((failure: unknown) => {
      if (!current) return
      setLoadError(messageFor(failure))
      setLoading(false)
    })
    return () => { current = false }
  }, [retryCount])

  function retryLoading() {
    setLoading(true)
    setLoadError(null)
    setRetryCount((count) => count + 1)
  }

  function startCreate() {
    setEditingId(null)
    setDraft(blankDraft)
    setFormError(null)
    setActionError(null)
    setNotice(null)
  }

  function startEdit(project: FilmProject) {
    setEditingId(project.id)
    setDraft({ title: project.title, genre: project.genre, synopsis: project.synopsis })
    setFormError(null)
    setActionError(null)
    setNotice(null)
  }

  async function saveProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setFormError(null)
    setActionError(null)
    setNotice(null)
    try {
      if (editingId) {
        const updated = await api.updateProject(editingId, draft)
        setProjects((previous) => previous.map((project) => project.id === updated.id ? updated : project))
        setNotice('Project changes saved.')
      } else {
        const created = await api.createProject(draft)
        setProjects((previous) => [...previous, created])
        setDraft(blankDraft)
        setNotice('Project created. Open it to add a scene.')
      }
      setEditingId(null)
      setDraft(blankDraft)
    } catch (failure) {
      setFormError(messageFor(failure))
    } finally {
      setSaving(false)
    }
  }

  async function deleteProject(projectId: string) {
    setDeletingId(projectId)
    setActionError(null)
    try {
      await api.deleteProject(projectId)
      setProjects((previous) => previous.filter((project) => project.id !== projectId))
      if (editingId === projectId) startCreate()
      setConfirmDeleteId(null)
    } catch (failure) {
      setActionError(messageFor(failure))
      setConfirmDeleteId(null)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="projects-view">
      <div className="page-heading">
        <div>
          <p className="eyebrow">YOUR FILM WORKSPACE</p>
          <h1>Projects</h1>
          <p>Keep each film’s scenes and storyboards together in one place.</p>
        </div>
        <button className="button button-primary" type="button" onClick={startCreate}>＋ New project</button>
      </div>

      <div className="projects-layout">
        <section className="panel" aria-labelledby="projects-heading">
          <div className="panel-heading">
            <div><p className="eyebrow">PROJECT LIBRARY</p><h2 id="projects-heading">Your projects</h2></div>
            <span className="panel-count" aria-label={`${projects.length} projects`}>{projects.length}</span>
          </div>

          {loading && <div className="storyboard-state" role="status"><span className="loading-spinner" aria-hidden="true" /><div><strong>Loading projects</strong><p>Connecting to your saved workspace…</p></div></div>}
          {!loading && loadError && (
            <div className="empty-state" role="alert">
              <span className="empty-symbol" aria-hidden="true">!</span>
              <h3>Projects couldn’t load</h3><p>{loadError}</p>
              <button className="button button-secondary" type="button" onClick={retryLoading}>Try again</button>
            </div>
          )}
          {!loading && !loadError && projects.length === 0 && (
            <div className="empty-state">
              <span className="empty-symbol" aria-hidden="true">✳</span>
              <p className="eyebrow">A FRESH PAGE</p><h3>Your first film begins here.</h3>
              <p>Create a project, then add its first scene. Your work is saved by the local Java service.</p>
            </div>
          )}
          {!loading && !loadError && projects.length > 0 && (
            <div className="project-list">
              {projects.map((project) => (
                <article className="project-card" key={project.id}>
                  <div className="project-card-top">
                    <span className="project-icon" aria-hidden="true">✳</span>
                    <span className="project-genre">{project.genre || 'Uncategorized'}</span>
                  </div>
                  <h3>{project.title}</h3>
                  <p>{project.synopsis || 'No synopsis added yet.'}</p>
                  <div className="project-card-actions">
                    <button className="project-open" type="button" onClick={() => onOpenProject(project.id)}>Open project <span aria-hidden="true">→</span></button>
                    {confirmDeleteId === project.id ? (
                      <div className="button-row" role="group" aria-label={`Confirm deleting ${project.title}`}>
                        <button className="button button-danger" type="button" disabled={deletingId === project.id} onClick={() => void deleteProject(project.id)}>{deletingId === project.id ? 'Deleting…' : 'Confirm'}</button>
                        <button className="button button-quiet" type="button" disabled={deletingId === project.id} onClick={() => setConfirmDeleteId(null)}>Keep</button>
                      </div>
                    ) : (
                      <div className="project-card-tools">
                        <button className="button button-quiet" type="button" onClick={() => startEdit(project)}>Edit</button>
                        <button className="button button-quiet" type="button" onClick={() => setConfirmDeleteId(project.id)}>Delete</button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
          {actionError && <p className="form-error" role="alert">{actionError}</p>}
        </section>

        <aside className="panel editor-panel" aria-labelledby="project-editor-heading">
          <div className="editor-panel-heading">
            <div>
              <p className="eyebrow">PROJECT DETAILS</p>
              <h2 id="project-editor-heading">{editingId ? 'Edit project' : 'New project'}</h2>
              <p>Start with a title and a few details about your film.</p>
            </div>
            {editingId && <button className="button button-quiet" type="button" onClick={startCreate}>Cancel</button>}
          </div>
          <form onSubmit={saveProject}>
            <div className="form-fields">
              <label className="form-field">Project title
                <input required autoComplete="off" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
              </label>
              <label className="form-field">Genre
                <input value={draft.genre} onChange={(event) => setDraft({ ...draft, genre: event.target.value })} placeholder="Drama, comedy, documentary…" />
              </label>
              <label className="form-field">Synopsis
                <textarea rows={4} value={draft.synopsis} onChange={(event) => setDraft({ ...draft, synopsis: event.target.value })} placeholder="What is this film about?" />
              </label>
            </div>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            {notice && <p className="form-success" role="status">{notice}</p>}
            <div className="editor-actions">
              <button className="button button-primary" type="submit" disabled={saving}>{saving ? 'Saving…' : editingId ? 'Save project' : 'Create project'}</button>
              {editingId && <button className="button button-secondary" type="button" onClick={startCreate}>New instead</button>}
            </div>
          </form>
        </aside>
      </div>
    </section>
  )
}

export default ProjectsView
