from flask_wtf import FlaskForm
from wtforms import (
    StringField, PasswordField, DateField,
    SelectField, TextAreaField, IntegerField, BooleanField,
)
from wtforms.validators import (
    DataRequired, Email, EqualTo, Length, ValidationError,
    NumberRange, InputRequired, Optional,
)
from app.models import User
from app.utils import parse_vnd_amount


def _norm_email(value):
    return value.strip().lower() if isinstance(value, str) else value

def _norm_username(value):
    return value.strip() if isinstance(value, str) else value

REQUIRED = 'Vui lòng nhập trường này.'
BAD_EMAIL = 'Email không hợp lệ.'
SHORT_PASSWORD = 'Mật khẩu phải có ít nhất 6 ký tự.'
MISMATCH = 'Mật khẩu xác nhận không khớp.'


class RegistrationForm(FlaskForm):
    username = StringField('Tên đăng nhập', validators=[DataRequired(REQUIRED), Length(min=3, max=64, message='Tên đăng nhập phải từ 3 đến 64 ký tự.')], filters=[_norm_username])
    email = StringField('Email', validators=[DataRequired(REQUIRED), Email(BAD_EMAIL), Length(max=120, message='Email không được vượt quá 120 ký tự.')], filters=[_norm_email])
    password = PasswordField('Mật khẩu', validators=[DataRequired(REQUIRED), Length(min=6, message=SHORT_PASSWORD)])
    confirm = PasswordField('Xác nhận mật khẩu', validators=[DataRequired(REQUIRED), EqualTo('password', MISMATCH)])

    def validate_username(self, username):
        if User.query.filter_by(username=username.data).first():
            raise ValidationError('Tên đăng nhập đã tồn tại.')

    def validate_email(self, email):
        if User.query.filter_by(email=email.data).first():
            raise ValidationError('Email đã được sử dụng.')


class LoginForm(FlaskForm):
    email = StringField('Email', validators=[DataRequired(REQUIRED), Email(BAD_EMAIL)], filters=[_norm_email])
    password = PasswordField('Mật khẩu', validators=[DataRequired(REQUIRED)])
    remember = BooleanField('Ghi nhớ đăng nhập')


class WalletForm(FlaskForm):
    """Form Thêm/Sửa Ví."""
    name = StringField('Tên ví', validators=[
        DataRequired(message='Vui lòng nhập tên ví.'),
        Length(max=100, message='Tên ví không được vượt quá 100 ký tự.')
    ])
    
    wallet_type = SelectField('Loại ví', choices=[
        ('cash', 'Tiền mặt'),
        ('bank', 'Tài khoản Ngân hàng'),
        ('ewallet', 'Ví điện tử (Momo, ZaloPay...)'),
        ('credit', 'Thẻ tín dụng')
    ], validators=[DataRequired(REQUIRED)])
    
    initial_balance = StringField(
        'Số dư ban đầu (VNĐ)', 
        validators=[
            Optional(),
            NumberRange(min=0, max=1000000000000, message="Số dư không hợp lệ.")
        ],
        filters=[parse_vnd_amount]
    )
    


CATEGORY_CHOICES = [
    ('food', 'Ăn uống'), ('transport', 'Di chuyển'), ('education', 'Học tập'),
    ('entertainment', 'Giải trí'), ('shopping', 'Mua sắm'), ('bills', 'Hóa đơn'),
    ('salary', 'Lương'), ('other', 'Khác'),
]
INCOME_CATEGORIES = {'salary', 'other'}
EXPENSE_CATEGORIES = {'food', 'transport', 'education', 'entertainment', 'shopping', 'bills', 'other'}


class TransactionForm(FlaskForm):
    """Form Thêm/Sửa Giao dịch."""
    # Tư duy tối ưu UX: Định nghĩa trực tiếp message tiếng Việt tại backend để giao diện hiển thị chuyên nghiệp, không cần xử lý chuỗi ở frontend.
    date = DateField('Ngày', validators=[
        DataRequired(message='Vui lòng chọn ngày giao dịch.')
    ], format=['%Y-%m-%d', '%m/%d/%Y'])
    
    # Chuyển DataRequired thành Optional để cho phép không chọn ví
    wallet_id = SelectField('Thanh toán bằng', coerce=int, validators=[
        Optional() 
    ])
    
    description = StringField('Mô tả', validators=[
        DataRequired(message='Vui lòng nhập mô tả cho giao dịch này.'), 
        Length(max=200, message='Mô tả không được vượt quá 200 ký tự.')
    ])
    
    amount = StringField('Số tiền', validators=[
        DataRequired(message='Vui lòng nhập số tiền giao dịch.'),
        NumberRange(min=1000, max=10000000000, message="Số tiền phải từ 1.000 đến 10.000.000.000 VNĐ.")
    ], filters=[parse_vnd_amount])
    
    category = SelectField('Danh mục', choices=CATEGORY_CHOICES, validators=[
        DataRequired(message='Vui lòng chọn danh mục cho giao dịch.')
    ])
    type = SelectField('Loại', choices=[('expense', 'Chi tiêu'), ('income', 'Thu nhập')], validators=[
        DataRequired(message='Vui lòng chọn loại giao dịch.')
    ])

    def validate_type(self, field):
        if field.data not in ('expense', 'income'):
            raise ValidationError('Loại giao dịch không hợp lệ.')

    def validate_category(self, field):
        cat = field.data
        loai = self.type.data
        if loai == 'income' and cat not in INCOME_CATEGORIES:
            raise ValidationError('Thu nhập chỉ có thể là "Lương" hoặc "Khác".')
        elif loai == 'expense' and cat not in EXPENSE_CATEGORIES:
            raise ValidationError('Danh mục "Lương" không áp dụng cho chi tiêu.')


class BudgetForm(FlaskForm):
    category = SelectField('Danh mục', choices=[
        ('food', 'Ăn uống'), ('transport', 'Di chuyển'), ('education', 'Học tập'),
        ('entertainment', 'Giải trí'), ('shopping', 'Mua sắm'), ('bills', 'Hóa đơn'), ('other', 'Khác'),
    ])
    month = SelectField('Tháng', choices=[(str(i), f'Tháng {i}') for i in range(1, 13)], validators=[DataRequired(REQUIRED)])
    year = IntegerField('Năm', validators=[DataRequired(REQUIRED), NumberRange(min=2020, max=2100, message='Năm phải từ 2020 đến 2100.')])
    amount = StringField('Số tiền ngân sách', validators=[DataRequired(REQUIRED), NumberRange(min=1000, max=1000000000000, message='Số tiền phải từ 1.000 đến 1.000.000.000.000 VNĐ.')], filters=[parse_vnd_amount])


class TaskForm(FlaskForm):
    title = StringField('Tiêu đề', validators=[DataRequired(REQUIRED), Length(max=100, message='Tiêu đề không được vượt quá 100 ký tự.')])
    description = TextAreaField('Mô tả', validators=[Optional()])
    deadline = DateField('Hạn chót', validators=[DataRequired(REQUIRED)], format=['%Y-%m-%d', '%m/%d/%Y'])
    status = SelectField('Trạng thái', choices=[('pending', 'Chờ xử lý'), ('in_progress', 'Đang thực hiện'), ('done', 'Hoàn thành')])
    progress = IntegerField('Tiến độ (%)', validators=[InputRequired(REQUIRED), NumberRange(min=0, max=100, message='Tiến độ phải từ 0 đến 100.')], default=0)
    milestone = SelectField('Cột mốc quan trọng', choices=[(0, 'Không'), (1, 'Có')], coerce=int)


class ForgotPasswordForm(FlaskForm):
    email = StringField('Email', validators=[DataRequired(REQUIRED), Email(BAD_EMAIL)], filters=[_norm_email])


class ResetPasswordForm(FlaskForm):
    password = PasswordField('Mật khẩu mới', validators=[DataRequired(REQUIRED), Length(min=6, message=SHORT_PASSWORD)])
    confirm = PasswordField('Xác nhận mật khẩu', validators=[DataRequired(REQUIRED), EqualTo('password', MISMATCH)])


class ChangePasswordForm(FlaskForm):
    old_password = PasswordField('Mật khẩu cũ', validators=[DataRequired(REQUIRED)])
    new_password = PasswordField('Mật khẩu mới', validators=[DataRequired(REQUIRED), Length(min=6, message=SHORT_PASSWORD)])
    confirm = PasswordField('Xác nhận mật khẩu mới', validators=[DataRequired(REQUIRED), EqualTo('new_password', MISMATCH)])
