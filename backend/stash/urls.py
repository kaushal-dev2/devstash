from django.urls import path
from rest_framework.routers import SimpleRouter

from stash import views

# SimpleRouter, not DefaultRouter: no browsable API root at /api/.
router = SimpleRouter()
router.register("items", views.ItemViewSet, basename="item")
router.register("collections", views.CollectionViewSet, basename="collection")

# These paths come before the router's, so "sidebar" is never read as an id.
urlpatterns = [
    path("dashboard/", views.DashboardView.as_view(), name="dashboard"),
    path("item-types/", views.ItemTypeListView.as_view(), name="item-types"),
    path("favorites/", views.FavoritesView.as_view(), name="favorites"),
    path("search/", views.SearchView.as_view(), name="search"),
    path("uploads/", views.UploadView.as_view(), name="uploads"),
    path(
        "collections/sidebar/",
        views.SidebarCollectionsView.as_view(),
        name="sidebar-collections",
    ),
]
urlpatterns += router.urls
