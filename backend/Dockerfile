FROM python:3.11-slim

# Install uv
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/

WORKDIR /app

# System dependencies for OpenCV, PostgreSQL, libgomp (PyTorch)
RUN apt-get update && apt-get install -y \
    libpq-dev \
    gcc \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Copy dependency files first for Docker layer caching
COPY pyproject.toml uv.lock ./

# Create venv and install dependencies (locked, no dev deps)
RUN uv sync --frozen --no-dev

# Copy project source
COPY . .

# Create required runtime directories
RUN mkdir -p media/violations media/avatars media/reports staticfiles weights

# Use the venv python for all commands
ENV PATH="/app/.venv/bin:$PATH"

CMD ["daphne", "-b", "0.0.0.0", "-p", "8000", "config.asgi:application"]
