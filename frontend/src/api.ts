/** A project record returned by the Java API. */
export interface FilmProject {
  id: string
  title: string
  genre: string
  synopsis: string
}

/** A scene record returned by the Java API. */
export interface Scene {
  id: string
  projectId: string
  title: string
  description: string
  location: string
  timeOfDay: string
  dialogue: string | null
  visualContext: string | null
}

/** A public shot record; Java exposes an API URL instead of its local image path. */
export interface Shot {
  id: string
  sceneId: string
  shotNumber: number
  description: string
  shotSize: string
  cameraAngle: string
  cameraMovement: string
  frameDescription: string | null
  imageUrl: string | null
}

/** The backend-relative path of an exported scene report. */
export interface SceneExport {
  reportPath: string
}

/** Editable project fields accepted by project create and replace operations. */
export type FilmProjectFields = Pick<FilmProject, 'title' | 'genre' | 'synopsis'>

/** Editable scene fields accepted by scene create and replace operations. */
export interface SceneFields {
  title: string
  description: string
  location: string
  timeOfDay: string
  dialogue?: string | null
}

/** Fields the backend permits a caller to patch on a shot. */
export type ShotChanges = Partial<
  Pick<Shot, 'description' | 'shotSize' | 'cameraAngle' | 'cameraMovement'>
> & {
  frameDescription?: string
}

/** A failed API request with a message suitable for display in a view. */
export class ApiError extends Error {
  readonly code: string
  readonly status: number | null

  constructor(
    message: string,
    code: string,
    status: number | null = null,
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

const API_BASE = '/api'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function pathSegment(id: string): string {
  return encodeURIComponent(id)
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch (failure) {
    if (failure instanceof DOMException && failure.name === 'AbortError') {
      throw failure
    }
    throw new ApiError(
      'Could not reach the FrameByFrame server. Check that the backend is running and try again.',
      'SERVER_UNREACHABLE',
      null,
      { cause: failure },
    )
  }

  // Java deliberately sends no body for successful deletes (204).
  if (response.status === 204) {
    return undefined as T
  }

  let text: string
  try {
    text = await response.text()
  } catch (failure) {
    throw new ApiError(
      'The connection to the FrameByFrame server was interrupted before the response arrived.',
      'SERVER_UNREACHABLE',
      response.status,
      { cause: failure },
    )
  }

  let payload: unknown
  if (text.length > 0) {
    try {
      payload = JSON.parse(text) as unknown
    } catch {
      payload = undefined
    }
  }

  if (!response.ok) {
    const backendError = isRecord(payload) ? payload : {}
    const hasBackendError = typeof backendError.error === 'string'
    const proxyUnavailable = !hasBackendError && (response.status === 502 || response.status === 503)
    const code = hasBackendError
      ? backendError.error as string
      : proxyUnavailable
        ? 'SERVER_UNREACHABLE'
        : `HTTP_${response.status}`
    const message = typeof backendError.message === 'string'
      ? backendError.message
      : proxyUnavailable
        ? 'Could not reach the FrameByFrame server. Check that the backend is running and try again.'
        : `The request failed with status ${response.status}.`
    throw new ApiError(message, code, response.status)
  }

  if (payload === undefined) {
    throw new ApiError(
      `The server returned an invalid JSON response (status ${response.status}).`,
      'INVALID_RESPONSE',
      response.status,
    )
  }

  return payload as T
}

function jsonRequest(method: string, fields: object): RequestInit {
  return { method, body: JSON.stringify(fields) }
}

export const api = {
  listProjects(): Promise<FilmProject[]> {
    return request<FilmProject[]>('/projects')
  },

  getProject(id: string): Promise<FilmProject> {
    return request<FilmProject>(`/projects/${pathSegment(id)}`)
  },

  createProject(fields: FilmProjectFields): Promise<FilmProject> {
    return request<FilmProject>('/projects', jsonRequest('POST', {
      title: fields.title,
      genre: fields.genre,
      synopsis: fields.synopsis,
    }))
  },

  updateProject(id: string, fields: FilmProjectFields): Promise<FilmProject> {
    return request<FilmProject>(`/projects/${pathSegment(id)}`, jsonRequest('PUT', {
      title: fields.title,
      genre: fields.genre,
      synopsis: fields.synopsis,
    }))
  },

  deleteProject(id: string): Promise<void> {
    return request<void>(`/projects/${pathSegment(id)}`, { method: 'DELETE' })
  },

  listScenes(projectId: string): Promise<Scene[]> {
    return request<Scene[]>(`/projects/${pathSegment(projectId)}/scenes`)
  },

  getScene(id: string): Promise<Scene> {
    return request<Scene>(`/scenes/${pathSegment(id)}`)
  },

  createScene(projectId: string, fields: SceneFields): Promise<Scene> {
    return request<Scene>(`/projects/${pathSegment(projectId)}/scenes`, jsonRequest('POST', {
      title: fields.title,
      description: fields.description,
      location: fields.location,
      timeOfDay: fields.timeOfDay,
      dialogue: fields.dialogue,
    }))
  },

  updateScene(id: string, fields: SceneFields): Promise<Scene> {
    return request<Scene>(`/scenes/${pathSegment(id)}`, jsonRequest('PUT', {
      title: fields.title,
      description: fields.description,
      location: fields.location,
      timeOfDay: fields.timeOfDay,
      dialogue: fields.dialogue,
    }))
  },

  deleteScene(id: string): Promise<void> {
    return request<void>(`/scenes/${pathSegment(id)}`, { method: 'DELETE' })
  },

  listShots(sceneId: string): Promise<Shot[]> {
    return request<Shot[]>(`/scenes/${pathSegment(sceneId)}/shots`)
  },

  /** Requests and saves the scene's ordered camera plan through Java. */
  generateBreakdown(sceneId: string): Promise<Shot[]> {
    return request<Shot[]>(`/scenes/${pathSegment(sceneId)}/breakdown`, { method: 'POST' })
  },

  /** Generates and saves the scene's shared visual context. */
  generateSceneContext(sceneId: string): Promise<Scene> {
    return request<Scene>(`/scenes/${pathSegment(sceneId)}/context`, { method: 'POST' })
  },

  /** Generates and saves one shot's frame description using its current camera plan. */
  generateShotDescription(shotId: string): Promise<Shot> {
    return request<Shot>(`/shots/${pathSegment(shotId)}/description`, { method: 'POST' })
  },

  updateShot(id: string, changes: ShotChanges): Promise<Shot> {
    return request<Shot>(`/shots/${pathSegment(id)}`, jsonRequest('PATCH', {
      ...(changes.description === undefined ? {} : { description: changes.description }),
      ...(changes.shotSize === undefined ? {} : { shotSize: changes.shotSize }),
      ...(changes.cameraAngle === undefined ? {} : { cameraAngle: changes.cameraAngle }),
      ...(changes.cameraMovement === undefined ? {} : { cameraMovement: changes.cameraMovement }),
      ...(changes.frameDescription === undefined ? {} : { frameDescription: changes.frameDescription }),
    }))
  },

  deleteShot(id: string): Promise<void> {
    return request<void>(`/shots/${pathSegment(id)}`, { method: 'DELETE' })
  },

  /** Regenerates one shot using saved backend data; no local file path is sent. */
  generateShotImage(id: string): Promise<Shot> {
    return request<Shot>(`/shots/${pathSegment(id)}/image`, { method: 'POST' })
  },

  /** Writes the saved scene and returns its backend-relative report path. */
  exportScene(sceneId: string): Promise<SceneExport> {
    return request<SceneExport>(`/scenes/${pathSegment(sceneId)}/export`, { method: 'POST' })
  },
}
