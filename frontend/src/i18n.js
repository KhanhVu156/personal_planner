import en from './en'

/** Ngôn ngữ nằm trong cookie để API, email và file mẫu CSV cũng biết. Đổi ngôn ngữ thì tải lại trang. */
export const isEnglish = /(?:^|; )lang=en(?:;|$)/.test(document.cookie)

export function toggleLanguage() {
  document.cookie = `lang=${isEnglish ? 'vi' : 'en'}; path=/; max-age=31536000; SameSite=Lax`
  window.location.reload()
}

/**
 * Chữ tiếng Việt chính là khóa tra trong en.js. Phần sau dấu # chỉ để phân biệt các nghĩa: 'Ví#danh sách'.
 */
export function t(text, values = {}) {
  const found = isEnglish ? en[text] ?? text : text.split('#')[0]
  if (typeof found === 'function') return found(values)
  return found.replace(/\{(\w+)\}/g, (_, name) => values[name])
}
