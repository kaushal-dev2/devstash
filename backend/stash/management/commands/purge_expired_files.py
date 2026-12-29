from django.core.management.base import BaseCommand

from stash import services


class Command(BaseCommand):
    help = "Delete uploaded files and images whose hour is up."

    def handle(self, *args: object, **options: object) -> None:
        count = services.purge_expired_files()
        self.stdout.write(f"Deleted {count} expired upload(s).")
