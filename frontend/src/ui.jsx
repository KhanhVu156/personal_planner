import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { formatNumber } from './format'

const ToastContext = createContext()
export const useToast = () => useContext(ToastContext)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const show = useCallback((message, isError = false) => setToast({ message, isError }), [])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.isError ? 7000 : 4000)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={show}>
      {children}
      <div className="toast-region" role="status">
        {toast && (
          <div className="toast">
            {toast.isError && <strong className="critical">Lỗi</strong>}
            <span>{toast.message}</span>
            <button className="text-button" onClick={() => setToast(null)}>Đóng</button>
          </div>
        )}
      </div>
    </ToastContext>
  )
}

/** <dialog> gốc của trình duyệt: có sẵn khóa focus, phím Esc và trả focus về nút đã mở. */
export function ConfirmDialog({ title, children, confirmLabel, onConfirm, onClose }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => ref.current.showModal(), [])

  async function confirm() {
    setBusy(true)
    await onConfirm()
    ref.current?.close()
  }

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && ref.current.close()} aria-label={title}>
      <div className="dialog-body">
        <h2>{title}</h2>
        <p>{children}</p>
        <div className="actions">
          <button className="button" onClick={() => ref.current.close()}>Hủy</button>
          <button className="button primary" onClick={confirm} disabled={busy}>{confirmLabel}</button>
        </div>
      </div>
    </dialog>
  )
}

export function Field({ label, hint, error, children }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': error || hint ? `${id}-note` : undefined })}
      {(error || hint) && <p id={`${id}-note`} className={error ? 'critical' : 'muted'}>{error || hint}</p>}
    </div>
  )
}

export function Select({ options, ...props }) {
  return (
    <select {...props}>
      {Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  )
}

/** Ô nhập tiền: hiển thị 1.500.000, còn state chỉ giữ chuỗi chữ số "1500000". */
export function MoneyInput({ value, onChange, ...props }) {
  return (
    <div className="affix">
      <input
        {...props}
        inputMode="numeric"
        autoComplete="off"
        value={value === '' ? '' : formatNumber(value)}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 13))}
      />
      <span aria-hidden="true">VND</span>
    </div>
  )
}

export function PageHeader({ title, children }) {
  useEffect(() => {
    document.title = `${title} - Personal Planner`
  }, [title])
  return (
    <header className="page-header">
      <h1>{title}</h1>
      {children && <div className="actions">{children}</div>}
    </header>
  )
}

export function Empty({ children, to, action }) {
  return (
    <div className="empty">
      <p>{children}</p>
      {to && <Link className="button" to={to}>{action}</Link>}
    </div>
  )
}

/** Trạng thái tải / lỗi dùng chung cho mọi trang có useApi. */
export function Loadable({ state, children }) {
  if (state.error) {
    return (
      <div className="empty" role="alert">
        <p>{state.error.message}</p>
        <button className="button" onClick={state.reload}>Thử lại</button>
      </div>
    )
  }
  if (!state.data) return <p className="empty muted" role="status">Đang tải...</p>
  return <div className={state.loading ? 'refreshing' : undefined}>{children(state.data)}</div>
}
