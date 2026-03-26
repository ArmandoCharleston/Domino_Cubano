import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { Login } from './pages/auth/Login'
import { Register } from './pages/auth/Register'
import { Help } from './pages/Help'
import { InviteFriends } from './pages/InviteFriends'
import { Messages } from './pages/Messages'
import { NewGame } from './pages/NewGame'
import { Profile } from './pages/Profile'
import { Settings } from './pages/Settings'
import { RequireAuth } from './components/auth/RequireAuth'
import { useAuthStore } from './store/authStore'

export default function App() {
  const token = useAuthStore((s) => s.token)

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Navigate to={token ? '/new' : '/login'} replace />}
        />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route path="/new" element={<NewGame />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/invite" element={<InviteFriends />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/help" element={<Help />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
