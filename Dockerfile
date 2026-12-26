# Builds the web app (web/) into static files served by nginx, which also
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

FROM nginx:alpine AS runner
COPY --from=builder /build/web/build /usr/share/nginx/html
# Rendered to /etc/nginx/conf.d/default.conf at start, with only API_URL filled in.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
ENV NGINX_ENVSUBST_FILTER=^API_URL$
EXPOSE 5173
CMD ["nginx", "-g", "daemon off;"]
