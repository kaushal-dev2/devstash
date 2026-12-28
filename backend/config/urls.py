from django.conf import settings
from django.contrib import admin
from django.urls import include, path, re_path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from config.views import FrontendView, HealthView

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

# Last: every other path is a React page. API, auth, admin and static paths are
# never caught (with or without the slash), so their unknown URLs keep Django's
# 404 and /admin still redirects to /admin/.
urlpatterns += [
    re_path(
        r"^(?!(?:api|_allauth|admin|static)(?:/|$)).*$",
        FrontendView.as_view(),
        name="frontend",
    )
]
