from django.urls import path

from billing import views

urlpatterns = [
    path("plans/", views.PlanListView.as_view(), name="plans"),
    path("orders/", views.OrderView.as_view(), name="orders"),
    path("mock/pay/", views.MockPayView.as_view(), name="mock-pay"),
    path("verify/", views.VerifyView.as_view(), name="verify"),
    path(
        "webhooks/razorpay/",
        views.RazorpayWebhookView.as_view(),
        name="razorpay-webhook",
    ),
]
