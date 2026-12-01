from django.urls import path

from .views import (
    RentalListingDetailView,
    RentalListingListCreateView,
    RentalRequestDetailView,
    RentalRequestListCreateView,
)

app_name = 'rentals'

urlpatterns = [
    path('', RentalListingListCreateView.as_view(), name='rental-list'),
    path('<int:pk>/', RentalListingDetailView.as_view(), name='rental-detail'),
    path('requests/', RentalRequestListCreateView.as_view(), name='rental-request-list'),
    path(
        'requests/<int:pk>/', RentalRequestDetailView.as_view(), name='rental-request-detail'
    ),
]
