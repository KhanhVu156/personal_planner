from datetime import datetime

from flask import Blueprint, jsonify
from flask_login import current_user, login_required

from app import db
from app.forms import TaskForm
from app.i18n import t
from app.models import Task
from app.utils import form_errors, iso_date, json_body, json_form, own_or_404

bp = Blueprint('tasks', __name__, url_prefix='/api/tasks')


def task_json(task):
    return {
        'id': task.id,
        'title': task.title,
        'description': task.description or '',
        'deadline': iso_date(task.deadline),
        'status': task.status,
        'progress': task.progress,
        'milestone': bool(task.milestone),
    }


@bp.route('')
@login_required
def list_tasks():
    """Việc đã xong xuống cuối; còn lại thì việc quan trọng (milestone) lên trước, cùng nhóm thì hạn gần nhất lên trước."""
    tasks = Task.query.filter_by(user_id=current_user.id).order_by(
        Task.status == 'done', Task.milestone.desc(), Task.deadline, Task.id).all()
    return jsonify(items=[task_json(t) for t in tasks])


@bp.route('/<int:id>')
@login_required
def get_task(id):
    return jsonify(task_json(own_or_404(Task, id)))


@bp.route('', methods=['POST'])
@bp.route('/<int:id>', methods=['PUT'])
@login_required
def save_task(id=None):
    task = own_or_404(Task, id) if id else Task(user_id=current_user.id)
    form = json_form(TaskForm)
    if not form.validate():
        return form_errors(form)
    task.title = form.title.data
    task.description = form.description.data
    task.deadline = datetime.combine(form.deadline.data, datetime.min.time())
    task.milestone = bool(form.milestone.data)
    task.status = form.status.data
    task.progress = form.progress.data
    # Giữ trạng thái và tiến độ khớp nhau
    if task.status == 'done':
        task.progress = 100
    elif task.progress == 100:
        task.status = 'done'
    elif task.progress > 0:
        task.status = 'in_progress'
    db.session.add(task)
    db.session.commit()
    return jsonify(message=t('Đã cập nhật công việc.' if id else 'Đã thêm công việc mới.'))


@bp.route('/<int:id>', methods=['DELETE'])
@login_required
def delete_task(id):
    db.session.delete(own_or_404(Task, id))
    db.session.commit()
    return jsonify(message=t('Đã xóa công việc.'))


@bp.route('/<int:id>/progress', methods=['POST'])
@login_required
def update_progress(id):
    task = own_or_404(Task, id)
    progress = json_body().get('progress')
    if type(progress) is not int or not 0 <= progress <= 100:
        return jsonify(error=t('Tiến độ không hợp lệ.')), 400
    task.progress = progress
    task.status = {0: 'pending', 100: 'done'}.get(progress, 'in_progress')
    db.session.commit()
    return jsonify(task_json(task))
