import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, Route, Routes, useLocation } from 'react-router'
import { GuestRoute, PrivateRoute, useAuth, useLeaveSession } from './auth'
import { isEnglish, t, toggleLanguage } from './i18n'
import { ChangePassword, ForgotPassword, Login, Profile, Register, ResetPassword } from './pages/Account'
import { BudgetForm, BudgetList } from './pages/Budgets'
import { Contact, Guide, Landing, NotFound, Privacy } from './pages/Public'
import { TaskForm, TaskList } from './pages/Tasks'
import { TransactionForm, TransactionList } from './pages/Transactions'
import { WalletForm, WalletList } from './pages/Wallets'

const Dashboard = lazy(() => import('./pages/Dashboard')) // tách riêng vì kéo theo thư viện biểu đồ

const NAV = [
  ['/dashboard', t('Tổng quan')],
  ['/transactions', t('Giao dịch')],
  ['/wallets', t('Ví tiền')],
  ['/budgets', t('Ngân sách')],
  ['/tasks', t('Công việc')],
  ['/profile', t('Cá nhân')],
]

function ThemeToggle() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const next = theme === 'dark' ? 'light' : 'dark'
  function toggle() {
    document.documentElement.dataset.theme = next
    localStorage.setItem('darkMode', next === 'dark' ? 'enabled' : 'disabled')
    setTheme(next)
  }
  return <button className="nav-link" onClick={toggle}>{next === 'dark' ? t('Nền tối') : t('Nền sáng')}</button>
}

function Layout() {
  const { user } = useAuth()
  const leave = useLeaveSession()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <>
      <nav className="nav" aria-label={t('Điều hướng chính')}>
        <div className="nav-inner">
          <Link className="wordmark" to={user ? '/dashboard' : '/'}>Planner</Link>
          <button className="nav-link nav-toggle" aria-expanded={open} aria-controls="nav-links" onClick={() => setOpen(!open)}>
            {open ? t('Đóng') : 'Menu'}
          </button>
          <div id="nav-links" className={open ? 'nav-links open' : 'nav-links'}>
            {user && NAV.map(([to, label]) => <NavLink key={to} className="nav-link" to={to}>{label}</NavLink>)}
            <span className="nav-spacer" />
            <button className="nav-link" lang={isEnglish ? 'vi' : 'en'} onClick={toggleLanguage}>{isEnglish ? 'Tiếng Việt' : 'English'}</button>
            <ThemeToggle />
            {user ? (
              <button className="nav-link" onClick={() => leave(user.is_demo ? '/' : '/login')}>{t('Đăng xuất')}</button>
            ) : (
              <>
                <NavLink className="nav-link" to="/login">{t('Đăng nhập')}</NavLink>
                <Link className="button primary" to="/register">{t('Đăng ký')}</Link>
              </>
            )}
          </div>
        </div>
      </nav>
      {user?.is_demo && (
        <div className="demo-banner">
          <span>{t('Bạn đang dùng thử với dữ liệu mẫu riêng. Tài khoản này tự xóa sau 24 giờ.')}</span>
          <button className="text-button" onClick={() => leave('/register')}>{t('Tạo tài khoản riêng')}</button>
        </div>
      )}
      <main>
        <Suspense fallback={<p className="empty muted" role="status">{t('Đang tải...')}</p>}>
          <Outlet />
        </Suspense>
      </main>
      <footer>
        <span>Personal Planner</span>
        <Link to="/guide">{t('Hướng dẫn sử dụng')}</Link>
        <Link to="/privacy">{t('Chính sách dữ liệu')}</Link>
        <Link to="/contact">{t('Liên hệ hỗ trợ')}</Link>
      </footer>
    </>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="guide" element={<Guide />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="contact" element={<Contact />} />
        <Route path="reset-password/:token" element={<ResetPassword />} />
        <Route element={<GuestRoute />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
        </Route>
        <Route element={<PrivateRoute />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="transactions" element={<TransactionList />} />
          <Route path="transactions/add" element={<TransactionForm />} />
          <Route path="transactions/edit/:id" element={<TransactionForm />} />
          <Route path="wallets" element={<WalletList />} />
          <Route path="wallets/add" element={<WalletForm />} />
          <Route path="wallets/edit/:id" element={<WalletForm />} />
          <Route path="budgets" element={<BudgetList />} />
          <Route path="budgets/add" element={<BudgetForm />} />
          <Route path="tasks" element={<TaskList />} />
          <Route path="tasks/add" element={<TaskForm />} />
          <Route path="tasks/edit/:id" element={<TaskForm />} />
          <Route path="profile" element={<Profile />} />
          <Route path="change-password" element={<ChangePassword />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
