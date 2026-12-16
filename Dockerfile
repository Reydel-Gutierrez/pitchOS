# Self-hosted REYS: one container running Next.js, with the SQLite database in /app/data.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# Prerendering reads the database, so build against an empty, migrated throwaway copy.
# Cached pages revalidate within a minute at runtime against the real database.
RUN mkdir -p data && DATABASE_URL=file:/tmp/build.db npm run db:migrate \
 && DATABASE_URL=file:/tmp/build.db npm run build && rm -rf data

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 \
    DATABASE_URL=file:/app/data/pitchos.db
# Full node_modules stays so `npm run db:migrate` / `db:seed` (tsx) work inside the container.
COPY --from=build /app ./
RUN mkdir -p /app/data && chown -R node:node /app/data
USER node
EXPOSE 3000
# Apply any new migrations, then start the server.
CMD ["sh", "-c", "npm run db:migrate && exec npm start"]
