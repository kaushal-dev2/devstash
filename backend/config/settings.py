"""Django settings for DevStash.

Every secret and environment-specific value comes from environment variables,
read from the `.env` file at the project root. See `.env.example` for the names.
"""

from datetime import timedelta
from pathlib import Path

import environ

from billing.keys import check_payment_settings
from config.env_log import protect_env_log

# backend/ (holds manage.py); the project root is one level up.
BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env(
    DJANGO_DEBUG=(bool, False),
    DJANGO_ALLOWED_HOSTS=(list, []),
)
protect_env_log()
# Real environment variables win over values in .env.
environ.Env.read_env(BASE_DIR.parent / ".env")

# Required: Django refuses to start without these.
SECRET_KEY = env("DJANGO_SECRET_KEY")
DATABASES = {"default": env.db("DATABASE_URL")}
# Production connects through Neon's pooler (PgBouncer in transaction mode), so
# follow Neon's Django guide: reuse connections for up to 5 minutes (Neon scales
# to zero after 5 idle minutes), check them before reuse, and skip server-side
# cursors, which transaction mode doesn't support.
DATABASES["default"] |= {
    "CONN_MAX_AGE": 300,
    "CONN_HEALTH_CHECKS": True,
    "DISABLE_SERVER_SIDE_CURSORS": True,
}

DEBUG = env("DJANGO_DEBUG")
ALLOWED_HOSTS = env("DJANGO_ALLOWED_HOSTS")


# Applications

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "rest_framework",
    "drf_spectacular",
    "allauth",
    "allauth.account",
    "allauth.headless",
    "allauth.socialaccount",
    "allauth.socialaccount.providers.github",
    "accounts",
    "billing",
    "stash",
]

# Must be set before the first migrate; changing it later is painful.
AUTH_USER_MODEL = "accounts.User"

AUTHENTICATION_BACKENDS = [
    # The admin login (email and password against the User table).
    "django.contrib.auth.backends.ModelBackend",
    # Sign-in through allauth's API.
    "allauth.account.auth_backends.AuthenticationBackend",
]


# Accounts (django-allauth, headless: React has the forms, allauth only the API)

ACCOUNT_LOGIN_METHODS = {"email"}
ACCOUNT_SIGNUP_FIELDS = ["email*", "password1*"]  # React checks "confirm password"
ACCOUNT_USER_MODEL_USERNAME_FIELD = None  # our User has no username
# Required locally, so the flow is real; optional on Vercel, where nobody can
# read the emails in the log (see "Email (Console Only)" in the overview).
EMAIL_VERIFICATION_REQUIRED = env.bool("EMAIL_VERIFICATION_REQUIRED", default=True)
ACCOUNT_EMAIL_VERIFICATION = "mandatory" if EMAIL_VERIFICATION_REQUIRED else "optional"
# Confirming the link signs in, but only in the browser that has the pending
# sign-up or sign-in (allauth checks the session), so a leaked link can't.
ACCOUNT_LOGIN_ON_EMAIL_CONFIRMATION = True
HEADLESS_ONLY = True  # never serve allauth's own HTML pages
# The React pages the emails link to. allauth makes a relative path absolute from
# the request's host, so links point at whichever site sent them (Vite, runserver
# or Vercel). HEADLESS_ONLY raises ImproperlyConfigured if one is missing.
HEADLESS_FRONTEND_URLS = {
    "account_confirm_email": "/verify-email/{key}",
    "account_reset_password": "/forgot-password",  # in "account already exists"
    "account_reset_password_from_key": "/reset-password/{key}",
    "account_signup": "/register",
    # GitHub sign-in: errors, and a GitHub account with no usable verified email.
    "socialaccount_login_error": "/auth/callback",
    "socialaccount_signup": "/auth/callback",
}

# Sign in with GitHub. The keys come from the environment, never a SocialApp row
# in the admin; without them GitHub is off and allauth doesn't list it.
GITHUB_CLIENT_ID = env("GITHUB_CLIENT_ID", default="")
GITHUB_CLIENT_SECRET = env("GITHUB_CLIENT_SECRET", default="")
SOCIALACCOUNT_PROVIDERS: dict[str, dict] = {"github": {}}
if GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET:
    SOCIALACCOUNT_PROVIDERS["github"]["APP"] = {
        "client_id": GITHUB_CLIENT_ID,
        "secret": GITHUB_CLIENT_SECRET,
    }
SOCIALACCOUNT_QUERY_EMAIL = True  # asks for user:email, so private emails arrive
# A GitHub-verified email that matches an account signs in to that account and
# links GitHub to it. allauth uses only emails GitHub marks verified for this.
SOCIALACCOUNT_EMAIL_AUTHENTICATION = True
SOCIALACCOUNT_EMAIL_AUTHENTICATION_AUTO_CONNECT = True
SOCIALACCOUNT_STORE_TOKENS = False  # we never call GitHub after sign-in

# No email is delivered: every email is printed to the log (see the overview).
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "allauth.account.middleware.AccountMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


# Passwords

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",  # noqa: E501
    },
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]


# Language and time: store UTC, the browser shows local time.

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True


# Static files. On Vercel, collectstatic runs at build time (STATIC_ROOT is set)
# and the CDN serves STATIC_ROOT at STATIC_URL. See docs/deploy-plan.md.

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
# React's build (build_frontend.sh writes it); only there after a build.
FRONTEND_BUILD_DIR = BASE_DIR / "frontend_build"
STATICFILES_DIRS = [FRONTEND_BUILD_DIR] if FRONTEND_BUILD_DIR.exists() else []

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Uploads (experimental; see docs/file-storage-plan.md). The storage
# implementation, picked by stash.providers.get_file_storage().
FILE_STORAGE = "postgres"
UPLOAD_MAX_BYTES = 3 * 1024 * 1024  # Vercel accepts at most 4.5 MB per request
UPLOAD_TOTAL_MAX_BYTES = 200 * 1024 * 1024  # across all users: Neon's free 1 GB
UPLOAD_LIFETIME = timedelta(hours=1)
UPLOADS_PER_HOUR = 10
# Keep every request Vercel lets through in memory (Django's default, 2.5 MB,
# would send a 3 MB upload to a temporary file). One file per request.
FILE_UPLOAD_MAX_MEMORY_SIZE = 4 * 1024 * 1024
DATA_UPLOAD_MAX_NUMBER_FILES = 1

# Plans (billing/plans.py). Limits apply to creating only; files and images are
# open to everyone and don't count.
FREE_ITEM_LIMIT = 50
FREE_COLLECTION_LIMIT = 3
PRO_PRICE_PAISE = 100_000  # Rs 1,000. Money is always whole paise.
PRO_DURATION_DAYS = 365
ORDERS_PER_HOUR = 10
# mock or razorpay, picked by billing.providers.get_payment_provider(). Neither
# moves money: live Razorpay keys are refused.
PAYMENT_PROVIDER = env("PAYMENT_PROVIDER", default="mock")
RAZORPAY_KEY_ID = env("RAZORPAY_KEY_ID", default="")
RAZORPAY_KEY_SECRET = env("RAZORPAY_KEY_SECRET", default="")
# Typed into the webhook's form in Razorpay's dashboard too. Not the key secret.
RAZORPAY_WEBHOOK_SECRET = env("RAZORPAY_WEBHOOK_SECRET", default="")
check_payment_settings(PAYMENT_PROVIDER, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)


# Django REST Framework

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication",
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 21,
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "DevStash API",
    "DESCRIPTION": "Snippets, prompts, commands, notes, files, images and links.",
    "VERSION": "0.1.0",
    "SERVE_INCLUDE_SCHEMA": False,
    # One name for the plan choices, used as both `id` and `plan`.
    "ENUM_NAME_OVERRIDES": {"PlanIdEnum": "billing.plans.PLAN_IDS"},
}


# Django's default, same-origin, also cuts off windows that DevStash itself opens, so a
# bank's page opened from Razorpay's checkout could never answer. This still isolates
# DevStash from sites that open it (docs/razorpay-plan.md, question 7).
SECURE_CROSS_ORIGIN_OPENER_POLICY = "same-origin-allow-popups"


# HTTPS, on whenever DEBUG is off (production). Tests read DEBUG from .env when
# settings load, so these stay off in local test runs; a test run with DEBUG off
# at load time (CI, say) would see every request redirected to HTTPS.

if not DEBUG:
    # Vercel ends HTTPS at its edge and sets X-Forwarded-Proto. Without this,
    # Django treats requests as HTTP and the CSRF origin check fails.
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    # Start small: a wrong HSTS value can lock browsers out for its whole length.
    # Raise to 31536000 once production is known to work.
    SECURE_HSTS_SECONDS = 3600
    # Covers only *.devstash-five-pearl.vercel.app, which has no subdomains. Vercel's
    # preview addresses sit beside it, not under it.
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True

# A vercel.app address can't join the browsers' HSTS preload list (only a domain
# you own can), so don't claim it. Revisit with a custom domain (step 41).
SILENCED_SYSTEM_CHECKS = ["security.W021"]


# Logging: with DEBUG off, Django's default logging prints no errors. Send the
# django logger to stdout, which Vercel keeps in its runtime logs.

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "loggers": {"django": {"handlers": ["console"], "level": "INFO"}},
}
