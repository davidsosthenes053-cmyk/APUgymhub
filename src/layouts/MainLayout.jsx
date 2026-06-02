import { Outlet } from 'react-router-dom'
import Sidebar from '../components/common/Sidebar'
import { useIsMobile } from '../lib/useIsMobile'
import { colors } from '../theme'

export default function MainLayout() {
  const isMobile = useIsMobile()
  return (
    <div style={{ minHeight: '100vh', background: colors.bg }}>
      <Sidebar />
       <div style={{
        marginLeft: isMobile ? 0 : 240,
        paddingTop: isMobile ? 56 : 0,
      }}>
      
        <div style={{ padding: isMobile ? '14px 14px 56px' : '28px 28px 64px' }}>
          <Outlet />
        </div>
      </div>
    </div>
  )
}