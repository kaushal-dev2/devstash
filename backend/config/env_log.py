"""Keep secrets out of the log when `.env` has a badly written line."""

import logging


def hide_invalid_lines(record: logging.LogRecord) -> bool:
    """django-environ logs a line it can't read in full, secret included. Say what to
    fix instead of showing it. A logging filter: True keeps the message."""
    if str(record.msg).startswith("Invalid line"):
        record.msg = "A line in .env can't be read (hidden). Write it as NAME=value."
        record.args = ()
    return True


def protect_env_log() -> None:
    """Call before reading `.env`."""
    logging.getLogger("environ.environ").addFilter(hide_invalid_lines)
