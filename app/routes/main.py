import os
import threading
from html import escape

from flask import Blueprint, abort, current_app, jsonify, send_from_directory

from app import send_email
from app.i18n import t
from app.utils import client_ip, json_body, rate_limit

bp = Blueprint('main', __name__)


def send_contact_email_async(app, name, email, message):
    """Chạy trong thread riêng để người dùng không phải chờ API gửi mail."""
    with app.app_context():
        html_content = f"""
        <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h3>Tin nhắn liên hệ mới</h3>
            <p><strong>Họ và tên:</strong> {escape(name)}</p>
            <p><strong>Email liên hệ:</strong> {escape(email)}</p>
            <p><strong>Nội dung:</strong></p>
            <div style="background-color: #f3f4f6; padding: 15px; white-space: pre-wrap;">{escape(message)}</div>
        </div>
        """
        text_content = f"Tin nhắn liên hệ mới:\nHọ và tên: {name}\nEmail: {email}\nNội dung:\n{message}"
        subject = f'[Personal Planner] Yêu cầu hỗ trợ từ {name}'
        send_email(subject, app.config['MAIL_DEFAULT_SENDER'], html_content, text_content)


@bp.route('/api/contact', methods=['POST'])
def contact():
    data = json_body()
    limits = {'name': 100, 'email': 120, 'message': 5000}
    values = {k: str(data.get(k) or '').strip() for k in limits}
    errors = {k: t('Vui lòng nhập trường này.') if not v else t('Tối đa {limit} ký tự.', limit=limits[k])
              for k, v in values.items() if not v or len(v) > limits[k]}
    if errors:
        return jsonify(error=t('Vui lòng kiểm tra lại thông tin.'), errors=errors), 400
    if not current_app.config.get('BREVO_API_KEY'):
        return jsonify(error=t('Chức năng gửi mail chưa được cấu hình. Vui lòng liên hệ qua email hoặc hotline.')), 503

    rate_limit('contact', client_ip(), 5, 60)
    app = current_app._get_current_object()
    threading.Thread(target=send_contact_email_async, args=(app, *values.values())).start()
    return jsonify(message=t('Đã tiếp nhận tin nhắn. Tôi sẽ phản hồi sớm nhất có thể!'))


@bp.route('/', defaults={'path': ''})
@bp.route('/<path:path>')
def spa(path):
    """Mọi đường dẫn còn lại đều do React Router xử lý."""
    if path.startswith('api/'):
        abort(404)
    dist = os.path.join(current_app.static_folder, 'dist')
    if not os.path.exists(os.path.join(dist, 'index.html')):
        abort(503, 'Chưa build giao diện: chạy "pnpm install && pnpm build" trong thư mục frontend.')
    return send_from_directory(dist, 'index.html')
