from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models
from django.db.models import Q

hex_color_validator = RegexValidator(
    regex=r"^#[0-9a-fA-F]{6}$",
    message="Enter a colour as # and 6 hex digits, for example #3b82f6.",
)


class ItemType(models.Model):
    """A kind of item: the 7 system types, or a user's own type (stretch S5)."""

    name = models.CharField(max_length=50)
    icon = models.CharField(max_length=50, help_text="A lucide icon name, e.g. Code.")
    color = models.CharField(max_length=7, validators=[hex_color_validator])
    is_system = models.BooleanField(default=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="item_types",
        help_text="Empty for system types.",
    )

    class Meta:
        # By id keeps the system order: snippet, prompt, command, ... link.
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "name"], name="unique_item_type_name_per_user"
            ),
            # Postgres never treats two NULLs as equal, so the rule above
            # alone would allow two system types with the same name.
            models.UniqueConstraint(
                fields=["name"],
                condition=Q(user__isnull=True),
                name="unique_system_item_type_name",
                violation_error_message="A system type with this name already exists.",
            ),
        ]

    def __str__(self) -> str:
        return self.name


class Tag(models.Model):
    """A tag. Each user has their own tags; two users can both have "react"."""

    name = models.CharField(max_length=50)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="tags"
    )

    class Meta:
        ordering = ["name"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "name"], name="unique_tag_name_per_user"
            ),
        ]

    def __str__(self) -> str:
        return self.name
