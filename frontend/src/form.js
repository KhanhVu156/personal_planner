import { useState } from 'react'
import { useToast } from './ui'

/**
 * State + submit cho form. submit(values) gọi API; lỗi từng trường do server trả về nằm ở errors.
 */
export function useForm(initial, submit) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const set = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }
  const bind = (name) => ({ name, value: values[name], onChange: (e) => set(name, e.target.value) })

  async function onSubmit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      await submit(values)
    } catch (err) {
      setErrors(err.errors || {})
      toast(err.message, true)
    } finally {
      setBusy(false)
    }
  }
  return { values, setValues, set, bind, errors, busy, onSubmit }
}
