from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone

from accounts.managers import UserManager


class User(AbstractUser):
    """A DevStash user. Signs in with an email address; there is no username."""

    username = None
    email = models.EmailField("email address", unique=True)
    pro_until = models.DateTimeField(
        null=True, blank=True, help_text="The user has Pro until this time."
    )
    editor_preferences = models.JSONField(default=dict, blank=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []  # createsuperuser asks only for email and password

    def __str__(self) -> str:
        return self.email

    @property
    def is_pro(self) -> bool:
        return self.pro_until is not None and self.pro_until > timezone.now()
