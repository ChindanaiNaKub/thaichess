FROM node:22-bookworm-slim AS builder

WORKDIR /app

# Build tools for native optional deps
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# Install all dependencies
RUN npm install

# Copy source code
COPY shared/ ./shared/
COPY server/ ./server/
COPY client/ ./client/
COPY scripts/ ./scripts/

# Build-time client env (Vite inlines these into the client bundle)
ARG VITE_POSTHOG_KEY
ARG VITE_POSTHOG_HOST
ARG VITE_SENTRY_DSN
ARG VITE_SENTRY_ENVIRONMENT
ARG VITE_SENTRY_RELEASE
ARG VITE_SENTRY_TRACES_SAMPLE_RATE
ARG SENTRY_AUTH_TOKEN
ENV VITE_POSTHOG_KEY=$VITE_POSTHOG_KEY
ENV VITE_POSTHOG_HOST=$VITE_POSTHOG_HOST
ENV VITE_SENTRY_DSN=$VITE_SENTRY_DSN
ENV VITE_SENTRY_ENVIRONMENT=$VITE_SENTRY_ENVIRONMENT
ENV VITE_SENTRY_RELEASE=$VITE_SENTRY_RELEASE
ENV VITE_SENTRY_TRACES_SAMPLE_RATE=$VITE_SENTRY_TRACES_SAMPLE_RATE
ENV SENTRY_AUTH_TOKEN=$SENTRY_AUTH_TOKEN

# Build the client (prepare:engine needs scripts/setup-browser-fairy-stockfish.mjs) and the server
RUN npm run build --workspace=client && npm run build --workspace=server \
  && if [ -n "$SENTRY_AUTH_TOKEN" ]; then \
       npx --yes sentry@4.9.0 sourcemap inject server/dist \
       && npx --yes sentry@4.9.0 sourcemap upload chindanai/makruk-server server/dist; \
     fi

# --- Production stage ---
FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
COPY server/package*.json ./server/
COPY client/package*.json ./client/

# Install workspace dependencies
RUN npm install

COPY shared/ ./shared/
COPY server/ ./server/
COPY scripts/ ./scripts/
COPY --from=builder /app/client/dist ./client/dist
COPY --from=builder /app/server/dist ./server/dist

# Create data directory for SQLite
RUN mkdir -p /app/data
ENV DATA_DIR=/app/data
ENV NODE_ENV=production

EXPOSE 3000

CMD ["node", "server/dist/server/src/index.js"]
