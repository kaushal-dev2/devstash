from django.urls import path

from billing import views

urlpatterns = [
    path("plans/", views.PlanListView.as_view(), name="plans"),
    path("orders/", views.OrderView.as_view(), name="orders"),
]
