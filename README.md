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

```
web/   SvelteKit app (static build)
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
pnpm dev:web   # http://localhost:5173
```

A local API cannot receive trigger deliveries, so new uploads only show in the
list once the API is deployed (or sign test events with the dev
`TRIGGER_SECRET`).

## Deploy the API

```sh
cd api
locci-functions env set AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=... TRIGGER_SECRET=...
pnpm run deploy
locci-storage buckets triggers create <bucket-id> drive-index \
  https://functions.locci.cloud/invoke/<project-id>/locci-drive-api/events/storage
```

The trigger prints its signing secret once: set it as `TRIGGER_SECRET`.

## Build the web app

```sh
VITE_API_URL=https://functions.locci.cloud/invoke/<project-id>/locci-drive-api pnpm --filter web build
# or: docker build --build-arg VITE_API_URL=... .
```

Add the deployed web origin to both the bucket (`locci-storage buckets cors`,
which replaces the list) and the API (`ALLOWED_ORIGINS`).

## License

MIT
