from django.urls import path

from stash import views

urlpatterns = [
    path("dashboard/", views.DashboardView.as_view(), name="dashboard"),
    path("item-types/", views.ItemTypeListView.as_view(), name="item-types"),
    path(
        "collections/sidebar/",
        views.SidebarCollectionsView.as_view(),
        name="sidebar-collections",
    ),
]
