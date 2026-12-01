from django.urls import path

from .views import (
    ConversationListCreateView,
    ConversationMessagesView,
    CookieTokenRefreshView,
    EmployeeDashboardView,
    EmployeeRegisterView,
    EmployerDashboardView,
    EmployerRegisterView,
    LoginView,
    LogoutView,
    MessageDetailView,
    MessageUnreadCountView,
    ProfileUpdateView,
    ProfileView,
    WorkerDetailView,
    WorkerListView,
)

app_name = 'accounts'

urlpatterns = [
    path('register/employer/', EmployerRegisterView.as_view(), name='register-employer'),
    path('register/employee/', EmployeeRegisterView.as_view(), name='register-employee'),
    path('login/', LoginView.as_view(), name='login'),
    path('token/refresh/', CookieTokenRefreshView.as_view(), name='token-refresh'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('profile/update/', ProfileUpdateView.as_view(), name='profile-update'),
    path('employer-dashboard/', EmployerDashboardView.as_view(), name='employer-dashboard'),
    path('employee-dashboard/', EmployeeDashboardView.as_view(), name='employee-dashboard'),
    path('workers/', WorkerListView.as_view(), name='worker-list'),
    path('workers/<uuid:pk>/', WorkerDetailView.as_view(), name='worker-detail'),
    path('conversations/', ConversationListCreateView.as_view(), name='conversation-list'),
    path(
        'conversations/<int:conversation_pk>/messages/',
        ConversationMessagesView.as_view(),
        name='conversation-messages',
    ),
    path('messages/unread-count/', MessageUnreadCountView.as_view(), name='message-unread-count'),
    path('messages/<int:pk>/', MessageDetailView.as_view(), name='message-detail'),
]
