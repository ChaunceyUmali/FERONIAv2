import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/admin/Dashboard'
import Animals from './pages/admin/Animals'
import ApprovalRequest from './pages/admin/ApprovalRequest'
import Enclosure from './pages/admin/Enclosure'
import Inventory from './pages/admin/Inventory'
import UserManagement from './pages/admin/UserManagement'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<Dashboard />} />
        <Route path="/admin/animals" element={<Animals />} />
        <Route path="/admin/approval-requests" element={<ApprovalRequest />} />
        <Route path="/admin/enclosure" element={<Enclosure />} />
        <Route path="/admin/inventory" element={<Inventory />} />
        <Route path="/admin/users" element={<UserManagement />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
