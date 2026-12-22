import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { useAuth } from '../auth'
import { useForm } from '../form'
import { formatDate } from '../format'
import { t } from '../i18n'
import { Field, PageHeader, useToast } from '../ui'

/** Form dạng danh sách ô nhập, dùng cho mọi trang tài khoản. fields: [tên, nhãn, type, autocomplete] */
function AccountForm({ title, intro, fields, initial = {}, submit, submitLabel, extra, footer }) {
  const form = useForm({ ...Object.fromEntries(fields.map(([name]) => [name, ''])), ...initial }, submit)
  return (
    <div className="narrow auth">
      <PageHeader title={title} />
      <form className="card" onSubmit={form.onSubmit} noValidate>
        {intro && <p className="muted">{intro}</p>}
        {fields.map(([name, label, type, autoComplete]) => (
          <Field key={name} label={label} error={form.errors[name]}>
            {(p) => <input {...p} type={type} autoComplete={autoComplete} {...form.bind(name)} />}
          </Field>
        ))}
        {extra?.(form)}
        <button className="button primary wide" disabled={form.busy}>{form.busy ? t('Đang xử lý...') : submitLabel}</button>
        {footer}
      </form>
    </div>
  )
}

const EMAIL = ['email', 'Email', 'email', 'email']
const NEW_PASSWORD = [
  ['password', t('Mật khẩu mới'), 'password', 'new-password'],
  ['confirm', t('Nhập lại mật khẩu mới'), 'password', 'new-password'],
]

export function Login() {
  const { login } = useAuth()
  return (
    <AccountForm
      title={t('Đăng nhập')}
      submitLabel={t('Đăng nhập')}
      fields={[EMAIL, ['password', t('Mật khẩu'), 'password', 'current-password']]}
      initial={{ remember: false }}
      submit={login} // GuestRoute tự chuyển trang khi đã có user
      extra={({ values, set }) => (
        <label className="check">
          <input type="checkbox" checked={values.remember} onChange={(e) => set('remember', e.target.checked)} />
          <span>{t('Ghi nhớ đăng nhập trong 30 ngày')}</span>
        </label>
      )}
      footer={<p className="form-links"><Link to="/forgot-password">{t('Quên mật khẩu?')}</Link><Link to="/register">{t('Tạo tài khoản')}</Link></p>}
    />
  )
}

export function Register() {
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <AccountForm
      title={t('Tạo tài khoản')}
      submitLabel={t('Đăng ký')}
      fields={[
        ['username', t('Tên đăng nhập'), 'text', 'username'],
        EMAIL,
        ['password', t('Mật khẩu (ít nhất 6 ký tự)'), 'password', 'new-password'],
        ['confirm', t('Nhập lại mật khẩu'), 'password', 'new-password'],
      ]}
      submit={async (values) => {
        toast((await api('/register', { method: 'POST', body: values })).message)
        navigate('/login')
      }}
      footer={<p className="form-links"><Link to="/login">{t('Đã có tài khoản? Đăng nhập')}</Link></p>}
    />
  )
}

export function ForgotPassword() {
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <AccountForm
      title={t('Quên mật khẩu')}
      intro={t('Nhập email đã đăng ký, chúng tôi sẽ gửi link đặt lại mật khẩu.')}
      submitLabel={t('Gửi link đặt lại')}
      fields={[EMAIL]}
      submit={async (values) => {
        toast((await api('/forgot-password', { method: 'POST', body: values })).message)
        navigate('/login')
      }}
      footer={<p className="form-links"><Link to="/login">{t('Quay lại đăng nhập')}</Link></p>}
    />
  )
}

export function ResetPassword() {
  const { token } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <AccountForm
      title={t('Đặt lại mật khẩu')}
      submitLabel={t('Đặt lại mật khẩu')}
      fields={NEW_PASSWORD}
      submit={async (values) => {
        toast((await api(`/reset-password/${encodeURIComponent(token)}`, { method: 'POST', body: values })).message)
        navigate('/login')
      }}
    />
  )
}

export function ChangePassword() {
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <AccountForm
      title={t('Đổi mật khẩu')}
      submitLabel={t('Đổi mật khẩu')}
      fields={[
        ['old_password', t('Mật khẩu hiện tại'), 'password', 'current-password'],
        ['new_password', t('Mật khẩu mới (ít nhất 6 ký tự)'), 'password', 'new-password'],
        ['confirm', t('Nhập lại mật khẩu mới'), 'password', 'new-password'],
      ]}
      submit={async (values) => {
        toast((await api('/change-password', { method: 'POST', body: values })).message)
        navigate('/profile')
      }}
      footer={<p className="form-links"><Link to="/profile">{t('Hủy')}</Link></p>}
    />
  )
}

export function Profile() {
  const { user } = useAuth()
  return (
    <div className="narrow">
      <PageHeader title={t('Cá nhân')} />
      <div className="card">
        <dl className="details">
          <div><dt>{t('Tên đăng nhập')}</dt><dd>{user.username}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>{t('Thành viên từ')}</dt><dd>{formatDate(user.created_at)}</dd></div>
        </dl>
        {!user.is_demo && <Link className="button" to="/change-password">{t('Đổi mật khẩu')}</Link>}
      </div>
    </div>
  )
}
