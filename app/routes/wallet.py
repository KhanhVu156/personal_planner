from flask import Blueprint, jsonify, request
from flask_login import current_user, login_required
from sqlalchemy import func

from app import db
from app.forms import WalletForm
from app.i18n import t
from app.models import Transaction, Wallet
from app.utils import form_errors, json_form, own_or_404

bp = Blueprint('wallets', __name__, url_prefix='/api/wallets')


def wallets_with_balance(user_id, is_active=True):
    """Số dư = số dư ban đầu + thu - chi. Một query GROUP BY cho tất cả ví (tránh N+1)."""
    flows = {}
    counts = {}
    rows = db.session.query(
        Transaction.wallet_id, Transaction.type, func.sum(Transaction.amount), func.count()
    ).filter(
        Transaction.user_id == user_id, Transaction.wallet_id.isnot(None)
    ).group_by(Transaction.wallet_id, Transaction.type).all()
    for wallet_id, type_, total, count in rows:
        sign = 1 if type_ == 'income' else -1
        flows[wallet_id] = flows.get(wallet_id, 0.0) + sign * float(total)
        counts[wallet_id] = counts.get(wallet_id, 0) + count

    wallets = Wallet.query.filter_by(user_id=user_id, is_active=is_active).order_by(Wallet.created_at.desc()).all()
    return [{
        'id': w.id,
        'name': w.name,
        'wallet_type': w.wallet_type,
        'initial_balance': float(w.initial_balance),
        'balance': float(w.initial_balance) + flows.get(w.id, 0.0),
        'transaction_count': counts.get(w.id, 0),
    } for w in wallets]


@bp.route('')
@login_required
def list_wallets():
    return jsonify(items=wallets_with_balance(current_user.id, is_active=request.args.get('hidden') != '1'))


@bp.route('', methods=['POST'])
@bp.route('/<int:id>', methods=['PUT'])
@login_required
def save_wallet(id=None):
    wallet = own_or_404(Wallet, id) if id else Wallet(user_id=current_user.id)
    form = json_form(WalletForm)
    if not form.validate():
        return form_errors(form)
    name = form.name.data.strip()
    # Tính cả ví đã ẩn vì DB có ràng buộc unique (user_id, name)
    duplicate = Wallet.query.filter(Wallet.user_id == current_user.id, Wallet.name == name, Wallet.id != id).first()
    if duplicate:
        taken = t('Tên ví này đã tồn tại.' if duplicate.is_active else 'Tên ví này đã tồn tại (đang nằm trong Ví đã ẩn).')
        return jsonify(error=t('Vui lòng kiểm tra lại thông tin.'), errors={'name': taken}), 400
    wallet.name = name
    wallet.wallet_type = form.wallet_type.data
    wallet.initial_balance = form.initial_balance.data or 0
    db.session.add(wallet)
    db.session.commit()
    return jsonify(message=t('Đã cập nhật thông tin ví.' if id else 'Đã thêm ví mới.'))


@bp.route('/<int:id>/<any(hide, restore):action>', methods=['POST'])
@login_required
def toggle_wallet(id, action):
    wallet = own_or_404(Wallet, id)
    wallet.is_active = action == 'restore'
    db.session.commit()
    text = 'Đã khôi phục ví "{name}".' if wallet.is_active else 'Đã ẩn ví "{name}".'
    return jsonify(message=t(text, name=wallet.name))


@bp.route('/<int:id>', methods=['DELETE'])
@login_required
def delete_wallet_permanent(id):
    """Xóa cứng ví cùng toàn bộ giao dịch của nó (giao diện phải cảnh báo trước)."""
    wallet = own_or_404(Wallet, id)
    count = Transaction.query.filter_by(wallet_id=id, user_id=current_user.id).delete()
    db.session.delete(wallet)
    db.session.commit()
    return jsonify(message=t('Đã xóa vĩnh viễn ví "{name}" và {count} giao dịch.', name=wallet.name, count=count))
