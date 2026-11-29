import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/admin/Dashboard'
import Animals from './pages/admin/Animals'
import Enclosure from './pages/admin/Enclosure'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<Dashboard />} />
        <Route path="/admin/animals" element={<Animals />} />
        <Route path="/admin/enclosure" element={<Enclosure />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
