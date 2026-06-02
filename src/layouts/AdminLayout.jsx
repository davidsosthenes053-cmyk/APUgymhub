import { Outlet } from 'react-router-dom'
import AdminSidebar from '../components/common/AdminSidebar'
import { useIsMobile } from '../lib/useIsMobile'
import { colors } from '../theme'

export default function AdminLayout() {
  const isMobile = useIsMobile()
  return (
    <div style={{ minHeight: '100vh', background: colors.bg, overflowX: 'hidden' }}>
      <AdminSidebar />
      <div style={{
        marginLeft: isMobile ? 0 : 240,
        paddingTop: isMobile ? 56 : 0,
        overflowX: 'hidden',
        maxWidth: '100%',
      }}>
        <div style={{
          padding: isMobile ? '14px 14px 56px' : '28px 28px 64px',
          maxWidth: '100%',
          boxSizing: 'border-box',
          overflowX: 'hidden',
        }}>
          <Outlet />
        </div>
      </div>
    </div>
  )
}