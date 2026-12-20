from django.contrib.auth import authenticate, login, logout
from ninja import Router, Schema

router = Router()


class LoginIn(Schema):
    username: str
    password: str


class UserOut(Schema):
    id: int
    username: str
    role: str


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
