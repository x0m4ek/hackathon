# API image. Build context: the repository root (Dokploy: Docker Context Path ".").
FROM node:24-slim AS build
WORKDIR /app
RUN npm install -g pnpm@10.20.0
# Manifests first so dependency install is cached until the lockfile changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/shared packages/shared
RUN pnpm install --frozen-lockfile
COPY apps/api apps/api
RUN pnpm --filter @eventloop/shared build && pnpm --filter api build

FROM node:24-slim
WORKDIR /app
RUN npm install -g pnpm@10.20.0
ENV NODE_ENV=production
COPY --from=build /app /app
# Event configs for `pnpm db:seed` from the container terminal.
COPY events events
WORKDIR /app/apps/api
EXPOSE 4000
# Apply pending migrations, then serve. Needs DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, JWT_SECRET, WEB_ORIGIN.
CMD ["sh", "-c", "pnpm db:migrate && node dist/main.js"]
