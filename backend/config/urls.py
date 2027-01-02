from django.contrib import admin
from django.urls import include, path, re_path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from config.views import FrontendView, HealthView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", HealthView.as_view(), name="health"),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="docs"),
    path("api/", include("accounts.urls")),
    path("api/billing/", include("billing.urls")),
    path("api/", include("stash.urls")),
    # Sign up, sign in, sign out and the session, for React (allauth headless).
    path("_allauth/", include("allauth.headless.urls")),
    # GitHub's return trip: with HEADLESS_ONLY this serves only provider routes.
    path("accounts/", include("allauth.urls")),
]

# Last: every other path is a React page. API, auth, admin and static paths are
# never caught (with or without the slash), so their unknown URLs keep Django's
# 404 and /admin still redirects to /admin/.
urlpatterns += [
    re_path(
        r"^(?!(?:api|_allauth|accounts|admin|static)(?:/|$)).*$",
        FrontendView.as_view(),
        name="frontend",
    )
]
