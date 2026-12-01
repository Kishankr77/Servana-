from django.urls import path

from .views import (
    ApplicationDetailView,
    ApplicationListCreateView,
    HiringRequestDetailView,
    HiringRequestListCreateView,
    JobDetailView,
    JobListCreateView,
    JobStatusView,
    NotificationDetailView,
    NotificationListView,
    NotificationReadAllView,
    NotificationUnreadCountView,
    SavedJobDetailView,
    SavedJobListCreateView,
)

app_name = 'jobs'

urlpatterns = [
    path('jobs/', JobListCreateView.as_view(), name='job-list'),
    path('jobs/<int:pk>/', JobDetailView.as_view(), name='job-detail'),
    path('jobs/<int:pk>/status/', JobStatusView.as_view(), name='job-status'),
    path('applications/', ApplicationListCreateView.as_view(), name='application-list'),
    path('applications/<int:pk>/', ApplicationDetailView.as_view(), name='application-detail'),
    path('hiring-requests/', HiringRequestListCreateView.as_view(), name='hiring-request-list'),
    path(
        'hiring-requests/<int:pk>/',
        HiringRequestDetailView.as_view(),
        name='hiring-request-detail',
    ),
    path('saved-jobs/', SavedJobListCreateView.as_view(), name='saved-job-list'),
    path('saved-jobs/<int:pk>/', SavedJobDetailView.as_view(), name='saved-job-detail'),
    path('notifications/', NotificationListView.as_view(), name='notification-list'),
    path(
        'notifications/unread-count/',
        NotificationUnreadCountView.as_view(),
        name='notification-unread-count',
    ),
    path(
        'notifications/read-all/',
        NotificationReadAllView.as_view(),
        name='notification-read-all',
    ),
    path(
        'notifications/<int:pk>/',
        NotificationDetailView.as_view(),
        name='notification-detail',
    ),
]
