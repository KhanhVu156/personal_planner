import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api, useApi } from '../api'
import { useForm } from '../form'
import { deadlineText, formatDate, priority, STATUSES } from '../format'
import { t } from '../i18n'
import { ConfirmDialog, Empty, Field, Loadable, PageHeader, Select, useToast } from '../ui'

export function PriorityTag({ task }) {
  const { key, label } = priority(task)
  return <span className={`tag tag-${key}`}>{label}</span>
}

export function TaskList() {
  const state = useApi('/tasks')
  const [deleting, setDeleting] = useState(null)
  const toast = useToast()

  async function remove() {
    try {
      toast((await api(`/tasks/${deleting.id}`, { method: 'DELETE' })).message)
      state.reload()
    } catch (err) {
      toast(err.message, true)
    }
  }

  return (
    <>
      <PageHeader title={t('Công việc')}>
        <Link className="button primary" to="/tasks/add">{t('Thêm công việc')}</Link>
      </PageHeader>
      <Loadable state={state}>
        {({ items }) => items.length === 0 ? (
          <Empty to="/tasks/add" action={t('Tạo công việc đầu tiên')}>{t('Chưa có công việc nào.')}</Empty>
        ) : (
          <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Bảng công việc')}>
            <table className="cards">
              <thead>
                <tr><th>{t('Công việc#cột')}</th><th>{t('Ưu tiên')}</th><th>{t('Hạn chót')}</th><th>{t('Trạng thái')}</th><th>{t('Tiến độ')}</th><th><span className="sr-only">{t('Thao tác')}</span></th></tr>
              </thead>
              <tbody>{items.map((task) => <TaskRow key={task.id} task={task} onDelete={setDeleting} />)}</tbody>
            </table>
          </div>
        )}
      </Loadable>
      {deleting && (
        <ConfirmDialog title={t('Xóa công việc?')} confirmLabel={t('Xóa công việc')} onConfirm={remove} onClose={() => setDeleting(null)}>
          {t('“{name}”. Không thể hoàn tác.', { name: deleting.title })}
        </ConfirmDialog>
      )}
    </>
  )
}

function TaskRow({ task: initial, onDelete }) {
  const [task, setTask] = useState(initial)
  const [progress, setProgress] = useState(initial.progress)
  const toast = useToast()

  useEffect(() => {
    setTask(initial)
    setProgress(initial.progress)
  }, [initial])

  // Chờ người dùng dừng kéo rồi mới lưu, nên giá trị cuối cùng luôn được gửi
  useEffect(() => {
    if (progress === task.progress) return
    const timer = setTimeout(async () => {
      try {
        setTask(await api(`/tasks/${task.id}/progress`, { method: 'POST', body: { progress } }))
      } catch (err) {
        setProgress(task.progress)
        toast(err.message, true)
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [progress, task, toast])

  return (
    <tr>
      <td className="wrap main">
        {task.title}
        {task.description && <p className="muted clamp" title={task.description}>{task.description}</p>}
      </td>
      <td className="lead"><PriorityTag task={task} /></td>
      <td className="nowrap">
        {formatDate(task.deadline)}
        {task.status !== 'done' && <p className="muted">{deadlineText(task.deadline)}</p>}
      </td>
      <td className="nowrap">{STATUSES[task.status]}</td>
      <td>
        <div className="progress-cell">
          <input type="range" min="0" max="100" value={progress} onChange={(e) => setProgress(Number(e.target.value))} aria-label={t('Tiến độ {name}', { name: task.title })} />
          <span>{progress}%</span>
        </div>
      </td>
      <td className="row-actions">
        <Link to={`/tasks/edit/${task.id}`} aria-label={t('Sửa {name}', { name: task.title })}>{t('Sửa')}</Link>
        <button className="text-button" onClick={() => onDelete(task)} aria-label={t('Xóa {name}', { name: task.title })}>{t('Xóa')}</button>
      </td>
    </tr>
  )
}

export function TaskForm() {
  const { id } = useParams()
  return (
    <div className="narrow">
      <PageHeader title={id ? t('Sửa công việc') : t('Thêm công việc')} />
      {id ? <EditTask id={id} /> : <TaskFields />}
    </div>
  )
}

function EditTask({ id }) {
  return <Loadable state={useApi(`/tasks/${id}`)}>{(task) => <TaskFields task={task} />}</Loadable>
}

function TaskFields({ task }) {
  const navigate = useNavigate()
  const toast = useToast()
  const form = useForm({
    title: task?.title || '',
    description: task?.description || '',
    deadline: task?.deadline || '',
    status: task?.status || 'pending',
    progress: task?.progress ?? 0,
    milestone: Number(task?.milestone || 0),
  }, async (values) => {
    toast((await api(task ? `/tasks/${task.id}` : '/tasks', { method: task ? 'PUT' : 'POST', body: values })).message)
    navigate('/tasks')
  })
  const { bind, errors, values } = form

  // Trạng thái và tiến độ đi cùng nhau, giống quy tắc ở server
  function changeStatus(e) {
    const status = e.target.value
    const progress = { pending: 0, done: 100 }[status] ?? (Number(values.progress) === 100 ? 50 : values.progress)
    form.setValues((v) => ({ ...v, status, progress }))
  }
  function changeProgress(e) {
    const progress = e.target.value
    const status = { 0: 'pending', 100: 'done' }[Number(progress)] || 'in_progress'
    form.setValues((v) => ({ ...v, progress, status }))
  }

  return (
    <form className="card" onSubmit={form.onSubmit} noValidate>
      <Field label={t('Tiêu đề')} error={errors.title}>{(p) => <input {...p} {...bind('title')} maxLength={100} />}</Field>
      <Field label={t('Mô tả')} error={errors.description}>{(p) => <textarea {...p} rows="3" {...bind('description')} />}</Field>
      <div className="grid-2">
        <Field label={t('Hạn chót')} error={errors.deadline}>{(p) => <input {...p} type="date" {...bind('deadline')} />}</Field>
        <Field label={t('Trạng thái')} error={errors.status}>{(p) => <Select {...p} {...bind('status')} onChange={changeStatus} options={STATUSES} />}</Field>
      </div>
      <Field label={t('Tiến độ: {progress}%', { progress: values.progress })} error={errors.progress}>
        {(p) => <input {...p} type="range" min="0" max="100" {...bind('progress')} onChange={changeProgress} />}
      </Field>
      <label className="check">
        <input type="checkbox" checked={!!values.milestone} onChange={(e) => form.set('milestone', Number(e.target.checked))} />
        <span>{t('Quan trọng')} <span className="muted">{t('(đóng góp trực tiếp vào mục tiêu lớn của bạn)')}</span></span>
      </label>
      <div className="actions">
        <Link className="button" to="/tasks">{t('Hủy')}</Link>
        <button className="button primary" disabled={form.busy}>{form.busy ? t('Đang lưu...') : t('Lưu công việc')}</button>
      </div>
    </form>
  )
}
