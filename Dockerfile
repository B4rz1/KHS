# KHS: one container runs the API and serves the web app (Expo web export) from the same domain.
# Railway builds this file from the main branch. Requires a PostgreSQL database (DATABASE_URL).

FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV CI=1 EXPO_NO_TELEMETRY=1 NEXT_TELEMETRY_DISABLED=1

# Install dependencies first so this layer is cached between code changes.
COPY package.json package-lock.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/i18n/package.json packages/i18n/
COPY apps/api/package.json apps/api/
COPY apps/mobile/package.json apps/mobile/
RUN npm ci --no-audit --no-fund

COPY . .
# Shared packages → API (Prisma client + Nest) → web app. The web app calls the API on the same origin.
RUN npm run build:packages \
 && npm run build:api \
 && npm run build:web

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production PORT=8080 WEB_DIST_DIR=/app/apps/mobile/dist
COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/packages/shared/package.json packages/shared/
COPY --from=build /app/packages/shared/dist packages/shared/dist
COPY --from=build /app/packages/i18n/package.json packages/i18n/
COPY --from=build /app/packages/i18n/dist packages/i18n/dist
COPY --from=build /app/apps/api/package.json /app/apps/api/prisma.config.ts apps/api/
COPY --from=build /app/apps/api/prisma apps/api/prisma
COPY --from=build /app/apps/api/dist apps/api/dist
COPY --from=build /app/apps/mobile/dist apps/mobile/dist
USER node
EXPOSE 8080
WORKDIR /app/apps/api
# Apply database migrations, add demo data when DEMO_MODE is not false (idempotent), then start.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/prisma/seed.js && node dist/src/main.js"]
