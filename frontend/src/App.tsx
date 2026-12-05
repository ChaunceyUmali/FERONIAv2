import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/admin/Dashboard'
import Animals from './pages/admin/Animals'
import Enclosure from './pages/admin/Enclosure'
import Inventory from './pages/admin/Inventory'
import UserManagement from './pages/admin/UserManagement'
import { VetDataProvider } from './context/VetDataContext'
import VetDashboard from './pages/vet/VetDashboard'
import VetAnimals from './pages/vet/VetAnimals'
import VetTreatments from './pages/vet/VetTreatments'
import VetFollowUps from './pages/vet/VetFollowUps'
import VetMedicalRecords from './pages/vet/VetMedicalRecords'

function VetPortalShell() {
  return (
    <VetDataProvider>
      <Outlet />
    </VetDataProvider>
  )
}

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
        <Route path="/admin/inventory" element={<Inventory />} />
        <Route path="/admin/users" element={<UserManagement />} />

        {/* Veterinarian Portal Routes (5 sidebar navigation pages) */}
        <Route path="/vet" element={<VetPortalShell />}>
          <Route index element={<Navigate to="/vet/dashboard" replace />} />
          <Route path="dashboard" element={<VetDashboard />} />
          <Route path="animals" element={<VetAnimals />} />
          <Route path="follow-ups" element={<VetFollowUps />} />
          <Route path="treatments" element={<VetTreatments />} />
          <Route path="records" element={<VetMedicalRecords />} />
          <Route path="medical-records" element={<VetMedicalRecords />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
