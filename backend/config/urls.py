from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from config.views import HealthView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", HealthView.as_view(), name="health"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("api/", include("stash.urls")),
]

if settings.DEBUG:
    # Development only: DRF's login page, to sign in as the demo user until
    # allauth arrives. TODO(12): remove when allauth's sign-in exists.
    urlpatterns += [path("api/dev-auth/", include("rest_framework.urls"))]
