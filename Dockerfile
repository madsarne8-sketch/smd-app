
# Build the Ledger API using Python 3.14 and uv.
FROM ghcr.io/astral-sh/uv:0.12.9-python3.14-trixie-slim

WORKDIR /app

# Make installs reproducible and Python logs appear immediately.
ENV UV_LINK_MODE=copy \
    UV_COMPILE_BYTECODE=1 \
    PYTHONUNBUFFERED=1

# Install locked production dependencies before copying source code.
# Docker can reuse this layer when only application code changes.
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

# Copy the application files and install the project.
COPY README.md ./
COPY src/ src/
RUN uv sync --frozen --no-dev

# Use the virtual environment directly.
ENV PATH="/app/.venv/bin:$PATH"

# Run the API without root privileges.
RUN useradd --system --no-create-home ledger
USER ledger

EXPOSE 8000

CMD ["fastapi", "run", "src/ledger/api.py", "--port", "8000"]
