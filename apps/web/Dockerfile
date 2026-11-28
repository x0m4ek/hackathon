# Web image. Build context: the repository root (Dokploy: Docker Context Path ".").
FROM node:24-slim AS build
WORKDIR /app
RUN npm install -g pnpm@10.20.0
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/
COPY packages/shared packages/shared
RUN pnpm install --frozen-lockfile
COPY apps/web apps/web
# NEXT_PUBLIC_* are inlined at build time: pass them as build args (Dokploy: Build-time Arguments).
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ARG NEXT_PUBLIC_DEMO_EVENT=dt-it-hackathon-2026
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_GOOGLE_CLIENT_ID=$NEXT_PUBLIC_GOOGLE_CLIENT_ID \
    NEXT_PUBLIC_DEMO_EVENT=$NEXT_PUBLIC_DEMO_EVENT \
    NEXT_TELEMETRY_DISABLED=1
RUN test -n "$NEXT_PUBLIC_API_URL" || (echo "Set the NEXT_PUBLIC_API_URL build arg" && exit 1)
RUN pnpm --filter @eventloop/shared build && pnpm --filter web build

FROM node:24-slim
WORKDIR /app
RUN npm install -g pnpm@10.20.0
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=build /app /app
WORKDIR /app/apps/web
EXPOSE 3000
CMD ["pnpm", "start", "-p", "3000"]
