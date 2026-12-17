# Self-hosted REYS: one container running Next.js, with the SQLite database in /app/data.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Public address, baked into prerendered pages (share-image links). Passed from .env by compose.
ARG SITE_URL
ENV SITE_URL=$SITE_URL
# Prerendering reads the database and needs at least one league, so build against a
# throwaway demo copy. Cached pages revalidate within a minute against the real database.
RUN mkdir -p data && export DATABASE_URL=file:/tmp/build.db \
 && npm run db:migrate && npm run db:seed && npm run build && rm -rf data /tmp/build.db

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 \
    DATABASE_URL=file:/app/data/pitchos.db
# Full node_modules stays so `npm run db:migrate` / `db:seed` (tsx) work inside the container.
COPY --from=build --chown=node:node /app ./
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
EXPOSE 3000
# Apply any new migrations, then start the server.
CMD ["sh", "-c", "npm run db:migrate && exec npm start"]
