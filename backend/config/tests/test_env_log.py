"""A badly written `.env` line must never put its secret in the log."""

from pathlib import Path

import environ
import pytest


def test_an_unreadable_line_is_reported_without_its_contents(
    tmp_path: Path,
    caplog: pytest.LogCaptureFixture,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("ENV_LOG_TEST", raising=False)
    env_file = tmp_path / ".env"
    env_file.write_text("SOME_SECRET: made-up-secret\nENV_LOG_TEST=fine\n")

    environ.Env.read_env(env_file)

    assert "NAME=value" in caplog.text
    assert "SOME_SECRET" not in caplog.text
    assert "made-up-secret" not in caplog.text
