import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { api, fetchMe } from './api'
import { Loadable, useToast } from './ui'

const AuthContext = createContext()
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, ready: false, error: null })

  const refresh = useCallback(async () => {
    try {
      setState({ user: await fetchMe(), ready: true, error: null })
    } catch (error) {
      setState({ user: null, ready: false, error })
    }
  }, [])

  useEffect(() => {
    refresh()
    window.addEventListener('session-expired', refresh)
    return () => window.removeEventListener('session-expired', refresh)
  }, [refresh])

  // Mỗi lần đổi phiên đều gọi lại /me để lấy đúng user và token CSRF mới
  const login = async (values) => {
    await api('/login', { method: 'POST', body: values })
    await refresh()
  }
  const startDemo = async () => {
    await api('/demo', { method: 'POST' })
    await refresh()
  }

  if (!state.ready) return <Loadable state={{ error: state.error, reload: refresh }} />
  return <AuthContext value={{ user: state.user, login, startDemo }}>{children}</AuthContext>
}

export function PrivateRoute() {
  const { user } = useAuth()
  const location = useLocation()
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
}

export function GuestRoute() {
  const { user } = useAuth()
  const from = useLocation().state?.from
  return user ? <Navigate to={from || '/dashboard'} replace /> : <Outlet />
}

/** Đăng xuất rồi tải lại trang ở địa chỉ mới, để không còn dữ liệu của phiên cũ trong bộ nhớ. */
export function useLeaveSession() {
  const toast = useToast()
  return async (to) => {
    try {
      await api('/logout', { method: 'POST' })
      window.location.assign(to)
    } catch (err) {
      toast(err.message, true)
    }
  }
}
