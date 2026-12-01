from django.urls import path

from .views import ServiceCategoryListView, ServiceListingDetailView, ServiceListingListCreateView

app_name = 'services'

urlpatterns = [
    path('categories/', ServiceCategoryListView.as_view(), name='category-list'),
    path('listings/', ServiceListingListCreateView.as_view(), name='listing-list'),
    path('listings/<int:pk>/', ServiceListingDetailView.as_view(), name='listing-detail'),
]
