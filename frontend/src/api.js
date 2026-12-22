import { useCallback, useEffect, useRef, useState } from 'react'
import { t } from './i18n'

let csrfToken = ''

export class ApiError extends Error {
  constructor(message, status, errors = {}) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  const isFile = body instanceof FormData
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      headers: {
        'X-CSRFToken': csrfToken,
        ...(body && !isFile && { 'Content-Type': 'application/json' }),
      },
      body: isFile ? body : body && JSON.stringify(body),
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new ApiError(t('Không kết nối được máy chủ. Vui lòng kiểm tra mạng và thử lại.'), 0)
  }
  const data = await res.json().catch(() => null)
  if (res.ok && data) return data
  // Phiên hết hạn giữa chừng: báo cho AuthProvider đưa về trang đăng nhập
  if (res.status === 401) window.dispatchEvent(new Event('session-expired'))
  throw new ApiError(data?.error || t('Máy chủ gặp lỗi. Vui lòng thử lại sau.'), res.status, data?.errors)
}

export async function fetchMe() {
  const { user, csrf_token } = await api('/me')
  csrfToken = csrf_token
  return user
}

/** Tải dữ liệu GET (path null = không tải); giữ dữ liệu cũ trong lúc tải lại để giao diện không bị giật. */
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const controller = useRef(null)

  const reload = useCallback(async () => {
    if (!path) return
    controller.current?.abort()
    const current = (controller.current = new AbortController())
    setState((s) => ({ ...s, error: null, loading: true }))
    try {
      const data = await api(path, { signal: current.signal })
      if (!current.signal.aborted) setState({ data, error: null, loading: false })
    } catch (error) {
      if (!current.signal.aborted) setState({ data: null, error, loading: false })
    }
  }, [path])

  useEffect(() => {
    reload()
    return () => controller.current?.abort()
  }, [reload])

  return { ...state, reload }
}
