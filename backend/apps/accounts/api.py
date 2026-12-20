from django.contrib.auth import authenticate, login, logout
from ninja import Router, Schema
from .models import User

router = Router()


class LoginIn(Schema):
    username: str
    password: str


class RegisterIn(Schema):
    username: str
    password: str
    role: str = User.Role.CANDIDATE


class UserOut(Schema):
    id: int
    username: str
    role: str


@router.post("/register", response={200: UserOut, 400: dict})
def register_view(request, payload: RegisterIn):
    username = payload.username.strip()
    if len(username) < 3:
        return 400, {"detail": "Tên tài khoản phải có ít nhất 3 ký tự."}
    if len(payload.password) < 6:
        return 400, {"detail": "Mật khẩu phải có ít nhất 6 ký tự."}
    if User.objects.filter(username=username).exists():
        return 400, {"detail": "Tên tài khoản đã tồn tại."}
    role = payload.role if payload.role in (User.Role.HR, User.Role.CANDIDATE) else User.Role.CANDIDATE
    user = User.objects.create_user(username=username, password=payload.password, role=role)
    login(request, user)
    return 200, {"id": user.id, "username": user.username, "role": user.role}


@router.post("/login", response={200: UserOut, 401: dict})
def login_view(request, payload: LoginIn):
    user = authenticate(request, username=payload.username, password=payload.password)
    if not user:
        return 401, {"detail": "Sai tài khoản hoặc mật khẩu"}
    login(request, user)
    return 200, {"id": user.id, "username": user.username, "role": user.role}


@router.post("/logout")
def logout_view(request):
    logout(request)
    return {"ok": True}


@router.get("/me", response={200: UserOut, 401: dict})
def me_view(request):
    if not request.user.is_authenticated:
        return 401, {"detail": "Chưa đăng nhập"}
    return 200, {"id": request.user.id, "username": request.user.username, "role": request.user.role}
