# REYS production image. Build: docker build -t reys .
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Next prerenders pages at build time, so it needs a database with the schema (empty is fine;
# public caches refresh from the real database within a minute of start). The session password
# here is a throwaway: the real one comes from deploy/.env at runtime.
ENV DATABASE_URL=file:/tmp/build.db
RUN node deploy/migrate.mjs && \
    SESSION_PASSWORD=build-time-placeholder-not-used-at-runtime-000 npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 \
    DATABASE_URL=file:/data/reys.db
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.ts ./next.config.ts
COPY drizzle ./drizzle
COPY deploy/migrate.mjs deploy/create-admin.mjs ./deploy/
RUN mkdir -p /data && chown node:node /data /app
USER node
VOLUME /data
EXPOSE 3000
# Apply any new migrations, then serve.
CMD ["sh", "-c", "node deploy/migrate.mjs && exec npx next start"]
