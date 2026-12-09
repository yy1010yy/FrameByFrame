import { useEffect, useState } from 'react'
import ProjectsView from './ProjectsView'
import StoryboardWorkspace from './StoryboardWorkspace'
import './App.css'

interface SceneRoute {
  sceneId: string
}

function readSceneRoute(): SceneRoute | null {
  const sceneId = new URLSearchParams(window.location.search).get('sceneId')
  return sceneId ? { sceneId } : null
}

function App() {
  const [sceneRoute, setSceneRoute] = useState<SceneRoute | null>(readSceneRoute)
  const [openedFromProject, setOpenedFromProject] = useState(false)

  useEffect(() => {
    function syncRouteFromHistory() {
      setSceneRoute(readSceneRoute())
      setOpenedFromProject(false)
    }

    window.addEventListener('popstate', syncRouteFromHistory)
    return () => window.removeEventListener('popstate', syncRouteFromHistory)
  }, [])

  function openScene(sceneId: string, projectId: string) {
    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.set('sceneId', sceneId)
    nextUrl.searchParams.set('projectId', projectId)
    window.history.pushState({ frameByFrameScene: true }, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`)
    setOpenedFromProject(true)
    setSceneRoute({ sceneId })
  }

  function closeScene() {
    if (openedFromProject) {
      window.history.back()
      return
    }

    const nextUrl = new URL(window.location.href)
    nextUrl.searchParams.delete('sceneId')
    nextUrl.searchParams.delete('projectId')
    window.history.replaceState({}, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`)
    setSceneRoute(null)
  }

  return (
    <>
      <div hidden={sceneRoute !== null}>
        <ProjectsView onOpenScene={openScene} />
      </div>
      {sceneRoute && (
        <StoryboardWorkspace
          key={sceneRoute.sceneId}
          sceneId={sceneRoute.sceneId}
          onBack={closeScene}
        />
      )}
    </>
  )
}

export default App
