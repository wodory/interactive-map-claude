import { Routes, Route } from 'react-router-dom'
import { FeedPage } from './pages/FeedPage'
import { WritePage } from './pages/WritePage'
import { StoryPage } from './pages/StoryPage'
import { ViewPage } from './pages/ViewPage'
import { StorageContext } from './storage/StorageContext'
import { LocalStorageAdapter } from './storage/LocalStorageAdapter'

const adapter = new LocalStorageAdapter()

function App() {
  return (
    <StorageContext.Provider value={adapter}>
      <Routes>
        <Route path="/" element={<FeedPage />} />
        <Route path="/write" element={<WritePage />} />
        <Route path="/story" element={<StoryPage />} />
        <Route path="/view/:id" element={<ViewPage />} />
      </Routes>
    </StorageContext.Provider>
  )
}

export default App
