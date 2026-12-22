import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import { formatNumber } from './format'
import { t } from './i18n'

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
            {toast.isError && <strong className="critical">{t('Lỗi')}</strong>}
            <span>{toast.message}</span>
            <button className="text-button" onClick={() => setToast(null)}>{t('Đóng')}</button>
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
          <button className="button" onClick={() => ref.current.close()}>{t('Hủy')}</button>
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

/** Dropdown cho form: nhận {giá trị: nhãn} và gọi onChange giống <input> để dùng được với bind() của useForm. */
export function Select({ options, onChange, ...props }) {
  return <Dropdown {...props} options={Object.entries(options)} onChange={(value) => onChange({ target: { value } })} />
}

/** Danh sách thả xuống tự vẽ. Focus luôn ở nút; mục đang trỏ tới được báo qua aria-activedescendant. */
export function Dropdown({ label, value, options, onChange, ...props }) {
  const listId = useId()
  const [active, setActive] = useState(null) // vị trí đang trỏ tới, null = đang đóng
  const open = active !== null
  const selected = options.findIndex(([v]) => v === value)
  const start = Math.max(selected, 0) // giá trị lạ (vd. sửa tay trên URL) thì trỏ vào mục đầu
  const last = options.length - 1

  useEffect(() => {
    if (active !== null) document.getElementById(`${listId}-${active}`).scrollIntoView({ block: 'nearest' })
  }, [active, listId])

  function choose(index) {
    setActive(null)
    if (index !== selected) onChange(options[index][0])
  }

  function onKeyDown(e) {
    const { key } = e
    if (key === 'Enter' || key === ' ') open ? choose(active) : setActive(start)
    else if (key === 'ArrowDown') setActive(open ? Math.min(active + 1, last) : start)
    else if (key === 'ArrowUp') setActive(open ? Math.max(active - 1, 0) : start)
    else if (key === 'Home') setActive(0)
    else if (key === 'End') setActive(last)
    else if (key === 'Escape' && open) setActive(null)
    else if (key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Gõ chữ cái đầu để nhảy tới mục kế tiếp bắt đầu bằng chữ đó
      const from = open ? active + 1 : start
      const order = options.map((_, i) => (from + i) % options.length)
      const match = order.find((i) => options[i][1].toLowerCase().startsWith(key.toLowerCase()))
      if (match !== undefined) setActive(match)
    } else return
    e.preventDefault()
  }

  return (
    <div className="dropdown">
      <button
        {...props} type="button" className="dropdown-button" role="combobox" aria-haspopup="listbox"
        aria-label={label} aria-expanded={open} aria-controls={`${listId}-list`}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={(e) => {
          e.currentTarget.focus() // Safari không tự focus nút khi bấm chuột, mà đóng danh sách lại dựa vào blur
          setActive(open ? null : start)
        }}
        onKeyDown={onKeyDown} onBlur={() => setActive(null)}
      >
        <span>{options[selected]?.[1]}</span>
        <svg width="12" height="8" viewBox="0 0 12 8" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m1 1.5 5 5 5-5" /></svg>
      </button>
      <ul id={`${listId}-list`} role="listbox" aria-label={label} aria-labelledby={label ? undefined : props.id} hidden={!open} onMouseDown={(e) => e.preventDefault()}>
        {options.map(([v, text], i) => (
          <li
            key={v} id={`${listId}-${i}`} role="option" aria-selected={i === selected}
            className={i === active ? 'active' : undefined} onMouseMove={() => i !== active && setActive(i)} onClick={() => choose(i)}
          >
            {text}
          </li>
        ))}
      </ul>
    </div>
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
        <button className="button" onClick={state.reload}>{t('Thử lại')}</button>
      </div>
    )
  }
  if (!state.data) return <p className="empty muted" role="status">{t('Đang tải...')}</p>
  return <div className={state.loading ? 'refreshing' : undefined}>{children(state.data)}</div>
}
