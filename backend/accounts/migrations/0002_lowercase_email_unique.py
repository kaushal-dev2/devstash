"""Make email unique regardless of case.

First lowercase the emails already stored, then add a unique constraint on
Lower("email"). If two users differ only by case, stop instead of merging them.
"""

from collections import Counter

import django.db.models.functions.text
from django.apps.registry import Apps
from django.db import migrations, models
from django.db.backends.base.schema import BaseDatabaseSchemaEditor


def lowercase_emails(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    User = apps.get_model("accounts", "User")
    users = list(User.objects.only("id", "email"))
    counts = Counter(user.email.strip().lower() for user in users)
    clashes = sorted(email for email, count in counts.items() if count > 1)
    if clashes:
        raise RuntimeError(
            "These emails belong to more than one user when case is ignored: "
            f"{', '.join(clashes)}. Merge or rename those users, then migrate again."
        )
    changed = []
    for user in users:
        lowered = user.email.strip().lower()
        if user.email != lowered:
            user.email = lowered
            changed.append(user)
    User.objects.bulk_update(changed, ["email"])


class Migration(migrations.Migration):
    dependencies = [
        ("accounts", "0001_user"),
        ("auth", "0012_alter_user_first_name_max_length"),
    ]

    operations = [
        migrations.RunPython(lowercase_emails, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name="user",
            constraint=models.UniqueConstraint(
                django.db.models.functions.text.Lower("email"),
                name="accounts_user_email_ci_unique",
            ),
        ),
    ]
