import { useEffect, useState } from 'react'
import ProjectsView from './ProjectsView'
import ScenesView from './ScenesView'
import StoryboardWorkspace from './StoryboardWorkspace'
import './App.css'

type AppRoute =
  | { screen: 'projects' }
  | { screen: 'scenes'; projectId: string }
  | { screen: 'storyboard'; projectId: string | null; sceneId: string }

function readRoute(): AppRoute {
  const query = new URLSearchParams(window.location.search)
  const sceneId = query.get('sceneId')
  const projectId = query.get('projectId')

  if (sceneId) return { screen: 'storyboard', projectId, sceneId }
  if (projectId) return { screen: 'scenes', projectId }
  return { screen: 'projects' }
}

function App() {
  const [route, setRoute] = useState<AppRoute>(readRoute)

  useEffect(() => {
    function syncRoute() {
      setRoute(readRoute())
    }

    window.addEventListener('popstate', syncRoute)
    return () => window.removeEventListener('popstate', syncRoute)
  }, [])

  function navigate(nextRoute: AppRoute) {
    const url = new URL(window.location.href)
    url.searchParams.delete('projectId')
    url.searchParams.delete('sceneId')

    if (nextRoute.screen !== 'projects') url.searchParams.set('projectId', nextRoute.projectId ?? '')
    if (nextRoute.screen === 'storyboard') url.searchParams.set('sceneId', nextRoute.sceneId)

    window.history.pushState({}, '', url.pathname + url.search + url.hash)
    setRoute(nextRoute)
  }

  function openStoryboard(sceneId: string, projectId: string) {
    navigate({ screen: 'storyboard', sceneId, projectId })
  }

  function backFromStoryboard(projectId: string | null) {
    if (projectId) navigate({ screen: 'scenes', projectId })
    else navigate({ screen: 'projects' })
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" type="button" onClick={() => navigate({ screen: 'projects' })} aria-label="FrameByFrame projects">
          <span className="brand-mark" aria-hidden="true">F<span>·</span>F</span>
          <span className="brand-name">FrameByFrame</span>
        </button>
        <div className="workspace-label">Project workspace</div>
      </header>

      <div className="app-main">
        {route.screen === 'projects' && <ProjectsView onOpenProject={(projectId) => navigate({ screen: 'scenes', projectId })} />}
        {route.screen === 'scenes' && (
          <ScenesView
            projectId={route.projectId}
            onBack={() => navigate({ screen: 'projects' })}
            onOpenScene={openStoryboard}
          />
        )}
        {route.screen === 'storyboard' && (
          <StoryboardWorkspace
            key={route.sceneId}
            sceneId={route.sceneId}
            projectId={route.projectId}
            onBack={backFromStoryboard}
          />
        )}
      </div>

      <footer className="page-footer">
        <span>FRAMEBYFRAME</span>
        <span>One frame at a time.</span>
      </footer>
    </div>
  )
}

export default App
