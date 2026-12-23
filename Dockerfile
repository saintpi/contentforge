# Stage 1 — build the SPA and the auth server.
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Fails the image build when .dockerignore hides a file the build needs,
# before the deployment server discovers it.
RUN npm run check:context

RUN npm run build

# Stage 2 — one Node process serves the API and the built SPA.
FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production \
    PORT=8080 \
    DATA_DIR=/data \
    STATIC_DIR=/app/dist

COPY package.json ./
COPY --from=build /app/dist ./dist
COPY --from=build /app/server/dist ./server/dist

# The database lives on the volume, so it has to stay writable by the
# unprivileged runtime user.
RUN mkdir -p /data && chown -R node:node /data /app
USER node

VOLUME ["/data"]
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/dist/index.js"]
