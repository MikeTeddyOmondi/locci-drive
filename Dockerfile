# Builds the web app (web/) into static files served by nginx.
# The API runs separately as a Locci Function: pass its URL at build time,
#   docker build --build-arg VITE_API_URL=https://functions.locci.cloud/invoke/<project>/locci-drive-api .
FROM node:22-alpine AS builder
WORKDIR /build
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY web/package.json web/
RUN pnpm install --frozen-lockfile --filter web
COPY web/ web/
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL
RUN pnpm --filter web build

FROM nginx:alpine AS runner
COPY --from=builder /build/web/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 5173
CMD ["nginx", "-g", "daemon off;"]
