#!/usr/bin/env bash
# Build the React app into backend/frontend_build/, where collectstatic and
# FrontendView find it. Vercel runs this from backend/ through the
# [tool.vercel.scripts] hook in pyproject.toml; locally, run it in Git Bash.
set -euo pipefail
cd ../frontend
npm ci
npm run build
