import { useState } from 'react'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import RoomSchedule from './pages/RoomSchedule'
import AutoAssign from './pages/AutoAssign'
import CallQueue from './pages/CallQueue'
import LoadBalance from './pages/LoadBalance'
import MovieList from './pages/MovieList'

function App() {
  const [currentPage, setCurrentPage] = useState('dashboard')

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard />
      case 'schedule':
        return <RoomSchedule />
      case 'assign':
        return <AutoAssign />
      case 'queue':
        return <CallQueue />
      case 'balance':
        return <LoadBalance />
      case 'movies':
        return <MovieList />
      default:
        return <Dashboard />
    }
  }

  return (
    <Layout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </Layout>
  )
}

export default App
