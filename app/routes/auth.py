from flask import Blueprint, current_app, jsonify, request
from flask_login import current_user, login_required, login_user, logout_user
from flask_wtf.csrf import generate_csrf
from itsdangerous import BadData, URLSafeTimedSerializer

from app import db, send_email
from app.forms import ChangePasswordForm, ForgotPasswordForm, LoginForm, RegistrationForm, ResetPasswordForm
from app.i18n import t
from app.models import User
from app.services.demo import create_demo_user
from app.utils import client_ip, form_errors, iso_date, json_form, rate_limit

bp = Blueprint('auth', __name__, url_prefix='/api')


def get_serializer():
    return URLSafeTimedSerializer(current_app.config['SECRET_KEY'], salt='password-reset')


def generate_token(user):
    # Kèm đuôi hash mật khẩu để link tự hết hiệu lực ngay sau khi đổi mật khẩu.
    return get_serializer().dumps([user.id, user.password_hash[-12:]])


def user_from_token(token, expiration=3600):
    try:
        user_id, fragment = get_serializer().loads(token, max_age=expiration)
    except (BadData, TypeError, ValueError):
        return None
    user = db.session.get(User, user_id)
    return user if user and user.password_hash[-12:] == fragment else None


def user_json(user):
    return {
        'username': user.username,
        'email': user.email,
        'created_at': iso_date(user.created_at),
        'is_demo': user.is_demo,
    }


def start_session(user, remember=False):
    logout_user()  # xóa cookie ghi nhớ của phiên trước (nếu có)
    login_user(user, remember=remember)
    return jsonify(user=user_json(user))


@bp.route('/me')
def me():
    user = user_json(current_user) if current_user.is_authenticated else None
    return jsonify(user=user, csrf_token=generate_csrf())


@bp.route('/register', methods=['POST'])
def register():
    form = json_form(RegistrationForm)
    if not form.validate():
        return form_errors(form)
    rate_limit('register', client_ip(), 30, 60)
    user = User(username=form.username.data, email=form.email.data)
    user.set_password(form.password.data)
    db.session.add(user)
    db.session.commit()
    return jsonify(message=t('Đăng ký thành công! Vui lòng đăng nhập.')), 201


@bp.route('/login', methods=['POST'])
def login():
    form = json_form(LoginForm)
    if not form.validate():
        return form_errors(form)
    ip = client_ip()
    rate_limit('login', f'{form.email.data}|{ip}', 10, 15)
    rate_limit('login-ip', ip, 50, 15)
    user = User.query.filter_by(email=form.email.data).first()
    if not user or user.is_demo or not user.check_password(form.password.data):
        return jsonify(error=t('Email hoặc mật khẩu không chính xác.')), 400
    return start_session(user, form.remember.data)


@bp.route('/demo', methods=['POST'])
def demo():
    rate_limit('demo', client_ip(), 30, 60)
    return start_session(create_demo_user())


@bp.route('/logout', methods=['POST'])
def logout():
    logout_user()
    return jsonify(message=t('Bạn đã đăng xuất.'))


@bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    form = json_form(ForgotPasswordForm)
    if not form.validate():
        return form_errors(form)
    rate_limit('forgot', form.email.data, 3, 60)
    rate_limit('forgot-ip', client_ip(), 20, 60)
    user = User.query.filter_by(email=form.email.data).first()
    if user and not user.is_demo:
        reset_url = f'{request.host_url}reset-password/{generate_token(user)}'
        html_content = f"""
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2>{t('Yêu cầu đặt lại mật khẩu')}</h2>
            <p>{t('Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <strong>Personal Planner</strong> dùng email này.')}</p>
            <p style="margin: 30px 0;">
                <a href="{reset_url}" style="background-color: #5266eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 32px;">{t('Đặt lại mật khẩu')}</a>
            </p>
            <p style="font-size: 13px;">{t('Link có hiệu lực trong 1 giờ và chỉ dùng được một lần. Nếu nút không hoạt động, hãy mở đường dẫn sau:')}</p>
            <p style="font-size: 13px; word-break: break-all;">{reset_url}</p>
            <p style="font-size: 12px; color: #70707d;">{t('Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.')}</p>
        </div>
        """
        text_content = '\n'.join([t('Để đặt lại mật khẩu, vui lòng truy cập:'), reset_url, '',
                                  t('Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.')])
        # Lỗi gửi mail đã được send_email ghi log; không báo ra ngoài để tránh lộ email nào có tài khoản.
        send_email(f"{t('Yêu cầu đặt lại mật khẩu')} - Personal Planner", user.email, html_content, text_content)
    return jsonify(message=t('Nếu email này có tài khoản, bạn sẽ nhận được hướng dẫn đặt lại mật khẩu.'))


@bp.route('/reset-password/<token>', methods=['POST'])
def reset_token(token):
    user = user_from_token(token)
    if not user:
        return jsonify(error=t('Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.')), 400
    form = json_form(ResetPasswordForm)
    if not form.validate():
        return form_errors(form)
    user.set_password(form.password.data)
    db.session.commit()
    return jsonify(message=t('Mật khẩu đã được cập nhật. Bạn có thể đăng nhập ngay.'))


@bp.route('/change-password', methods=['POST'])
@login_required
def change_password():
    if current_user.is_demo:
        return jsonify(error=t('Không thể đổi mật khẩu của tài khoản dùng thử.')), 403
    form = json_form(ChangePasswordForm)
    if not form.validate():
        return form_errors(form)
    if not current_user.check_password(form.old_password.data):
        return jsonify(error=t('Vui lòng kiểm tra lại thông tin.'), errors={'old_password': t('Mật khẩu cũ không chính xác.')}), 400
    current_user.set_password(form.new_password.data)
    db.session.commit()
    # Mọi phiên cũ vừa hết hiệu lực: cấp lại phiên cho thiết bị này
    login_user(current_user._get_current_object(), remember='remember_token' in request.cookies)
    return jsonify(message=t('Đổi mật khẩu thành công. Các thiết bị khác đã bị đăng xuất.'))
