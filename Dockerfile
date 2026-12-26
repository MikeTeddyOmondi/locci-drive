# Builds the web app (web/) into a Node server, which serves the UI and
# proxies /api to the drive API (a Locci Function). Give its URL at run time:
#   docker run -e API_URL=https://functions.locci.cloud/invoke/<project>/locci-drive-api -p 5173:5173 <image>
FROM node:22-alpine AS builder
WORKDIR /build
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY web/package.json web/
RUN pnpm install --frozen-lockfile --filter web
COPY web/ web/
RUN pnpm --filter web build

FROM node:22-alpine AS runner
WORKDIR /app
# adapter-node bundles everything it needs into build/, so no node_modules here.
COPY --from=builder /build/web/build build
ENV NODE_ENV=production PORT=5173
USER node
EXPOSE 5173
CMD ["node", "build"]
