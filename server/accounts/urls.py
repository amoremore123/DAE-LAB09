from django.urls import path

from .views import LoginTokenView, LogoutView, MeView, RefreshTokenView

urlpatterns = [
    path('token/', LoginTokenView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', RefreshTokenView.as_view(), name='token_refresh'),
    path('auth/me/', MeView.as_view(), name='me'),
    path('auth/logout/', LogoutView.as_view(), name='logout'),
]
