from flask import Blueprint, jsonify, request
from flask_login import current_user, login_required

from app import db
from app.forms import BudgetForm
from app.i18n import t
from app.models import Budget
from app.utils import form_errors, json_form, own_or_404

bp = Blueprint('budgets', __name__, url_prefix='/api/budgets')


@bp.route('')
@login_required
def list_budgets():
    query = Budget.query.filter_by(user_id=current_user.id)
    for field in ('month', 'year'):  # lọc độc lập: chỉ tháng, chỉ năm hoặc cả hai
        value = request.args.get(field, type=int)
        if value:
            query = query.filter_by(**{field: value})
    budgets = query.order_by(Budget.year.desc(), Budget.month.desc(), Budget.category).all()
    return jsonify(items=[
        {'id': b.id, 'category': b.category, 'month': b.month, 'year': b.year, 'amount': float(b.amount)}
        for b in budgets
    ])


@bp.route('', methods=['POST'])
@login_required
def save_budget():
    """Thêm mới, hoặc cập nhật nếu danh mục đó đã có ngân sách trong tháng."""
    form = json_form(BudgetForm)
    if not form.validate():
        return form_errors(form)
    key = {'user_id': current_user.id, 'category': form.category.data,
           'month': int(form.month.data), 'year': form.year.data}
    budget = Budget.query.filter_by(**key).first()
    if not budget:
        budget = Budget(**key)
        db.session.add(budget)
    budget.amount = form.amount.data
    db.session.commit()
    return jsonify(message=t('Đã lưu ngân sách tháng {month}/{year}.', month=budget.month, year=budget.year))


@bp.route('/<int:id>', methods=['DELETE'])
@login_required
def delete_budget(id):
    db.session.delete(own_or_404(Budget, id))
    db.session.commit()
    return jsonify(message=t('Đã xóa ngân sách.'))
