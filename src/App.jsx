import { BrowserRouter, Routes, Route } from 'react-router-dom'
import ErrorBoundary from './components/common/ErrorBoundary'   
import Login from './pages/Login'
import Signup from './pages/Signup'
import ResetPassword from './pages/ResetPassword'
import Dashboard from './pages/Dashboard'
import Tracker from './pages/Tracker'
import Booking from './pages/Booking'
import Profile from './pages/Profile'
import Programs from './pages/Programs'
import Announcements from './pages/Announcements'
import Feedback from './pages/Feedback'
import Merchandise from './pages/Merchandise'
import HelpCenter from './pages/HelpCenter'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminMembers from './pages/admin/AdminMembers'
import AdminSessions from './pages/admin/AdminSessions'
import AdminAnnouncements from './pages/admin/AdminAnnouncements'
import AdminMemberships from './pages/admin/AdminMemberships'
import AdminFeedback from './pages/admin/AdminFeedback'
import AdminMerchandise from './pages/admin/AdminMerchandise'
import MainLayout from './layouts/MainLayout'
import AdminLayout from './layouts/AdminLayout'
import ProtectedRoute from './components/common/ProtectedRoute'
import AdminRoute from './components/common/AdminRoute'
import AdminContacts from './pages/admin/AdminContacts'

export default function App() {
  return (
    <ErrorBoundary>                                             
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/reset-password" element={<ResetPassword />} />

          <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/booking" element={<Booking />} />
            <Route path="/tracker" element={<Tracker />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/announcements" element={<Announcements />} />
            <Route path="/merchandise" element={<Merchandise />} />
            <Route path="/feedback" element={<Feedback />} />
            <Route path="/help" element={<HelpCenter />} />
            <Route path="/profile" element={<Profile />} />
          </Route>

          <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/members" element={<AdminMembers />} />
            <Route path="/admin/sessions" element={<AdminSessions />} />
            <Route path="/admin/announcements" element={<AdminAnnouncements />} />
            <Route path="/admin/memberships" element={<AdminMemberships />} />
            <Route path="/admin/feedback" element={<AdminFeedback />} />
            <Route path="/admin/merchandise" element={<AdminMerchandise />} />
            <Route path="/admin/contacts" element={<AdminContacts />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>                                            
  )
}