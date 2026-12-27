# Locci Drive

A small file drive built on Locci: a Svelte web app, an API running as a Locci
Function, and a Locci Storage bucket.

- **Uploads and downloads** go straight between the browser and
  `s3.locci.cloud` with short-lived presigned URLs. The API signs them with the
  bucket's own S3 key, which never leaves the function. The bucket's CORS
  origins let the browser make those requests.
- **The file list** is a KV index kept up to date by a Locci Storage trigger:
  every object created or deleted in the bucket (from the app, the CLI, or any
  S3 client) is POSTed, signed, to the API's `/events/storage`.
- **Accounts**: email and password, stored in KV (PBKDF2-SHA256). Signing in
  sets a JWT in an `HttpOnly; Secure; SameSite=Lax` cookie, and every file
  route requires it. Each user's objects live under `u/<userId>/` in the
  bucket, a prefix the API adds itself, so users only ever see their own files.
  Five failed logins for one email lock it for 15 minutes (429 with
  `Retry-After`).
  `DELETE /api/auth/account` with `{ "password": "..." }` removes the account,
  every object under its prefix, and its file index.
- **One origin**: the web app calls the API at `/api`, which its own Node
  server (`web/src/hooks.server.ts`) forwards to the function named by
  `API_URL`, so the session cookie is first-party.

```
web/   SvelteKit app (adapter-node: serves the UI, proxies /api)
api/   Hono app, built to WASM and deployed with locci-functions
```

## Set up

```sh
pnpm install

# Bucket, S3 key, CORS origin (Locci Storage CLI 0.8.0+)
locci-storage buckets create locci-drive --max-size 500 --max-file-size 50
locci-storage buckets s3-keys create <bucket-id> locci-drive-api   # prints the env lines
locci-storage buckets cors <bucket-id> http://localhost:5173

# API env: copy and fill in
cp api/.locci-functions.env.example api/.locci-functions.env
```

## Run locally

```sh
pnpm dev:api   # http://localhost:3489
pnpm dev:web   # http://localhost:5173, /api proxied to the local API
```

A local API cannot receive trigger deliveries, so new uploads only show in the
list once the API is deployed (or sign test events with the dev
`TRIGGER_SECRET`). To run the web app against the deployed API instead:

```sh
API_URL=https://functions.locci.cloud/invoke/<project-id>/locci-drive-api pnpm dev:web
```

## Deploy the API

```sh
cd api
locci-functions env set AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=... TRIGGER_SECRET=... \
  JWT_SECRET=$(openssl rand -hex 32)
pnpm run deploy   # builds the WASM, then deploys it
locci-storage buckets triggers create <bucket-id> drive-index \
  https://functions.locci.cloud/invoke/<project-id>/locci-drive-api/events/storage
```

The trigger prints its signing secret once: set it as `TRIGGER_SECRET`.

## Serve the web app

On Locci Deployments: root directory `web`, render mode auto (it detects
adapter-node and runs `node build`), and the env var
`API_URL=https://functions.locci.cloud/invoke/<project-id>/locci-drive-api`.

Or with Docker:

```sh
docker build -t locci-drive-web .
docker run -p 5173:5173 \
  -e API_URL=https://functions.locci.cloud/invoke/<project-id>/locci-drive-api locci-drive-web
```

Serve it over HTTPS (the session cookie is `Secure`; browsers allow that on
`localhost` only), and add its origin to the bucket's CORS origins
so browsers can upload. The command replaces the list, and takes it
comma-separated as one argument:

```sh
locci-storage buckets cors <bucket-id> https://drive.example.com,http://localhost:5173
```

## License

MIT
