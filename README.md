# maestria-media-service

Standalone polyrepo for the media service. gRPC server that owns the
**media concerns** of the platform: presigned-URL generation for raw
video uploads and confirmation of completed uploads (with HLS URL
handback to the catalog service).

This repo is part of the `test-microservicios` polyrepo platform. The
topology hub is [maestria-architecture](https://github.com/test-microservicios/maestria-architecture).

## Media ownership (service-autonomy spec)

`maestria-media-service` is the **architectural owner** of media
concerns in the platform. This is the explicit boundary declared in
the platform-architecture design:

> **`maestria-media-service` SHALL be recorded as the media owner**
> while full S3 consolidation MAY be deferred.
>
> — `service-autonomy` spec, "Explicit autonomy exceptions" scenario

What "media owner" means in this slice:

- Presigned URLs for raw video uploads are generated here, not in
  api-gateway or catalog-service.
- The bucket (`udemy-media`) and the object key layout
  (`raw-videos/<lessonId>/<fileName>`) are owned by this service.
- `ConfirmVideoUpload` is the single integration point with the
  catalog service for marking a lesson's video as ready and writing
  the HLS URL.

What is **NOT** in this slice (deferred to a future change):

- Full S3 consolidation. The media backend today is the MinIO host
  that `maestria-infra` brings up on the external network. The
  local+presigned upload flow is preserved as-is.
- Auth0 token validation. **Auth0 lives at `maestria-api-gateway`
  only** — this service trusts the gRPC caller.

## Overview

| Field | Value |
|-------|-------|
| Runtime | Node.js 22 (NestJS 11 microservice) |
| Transport | gRPC, port `50053` |
| Proto package | `media` |
| Contracts | [maestria-grpc-contracts](https://github.com/test-microservicios/maestria-grpc-contracts) — `media.proto` mirrored in `contracts/` |
| Persistence | None (S3/MinIO bucket, no service-owned PostgreSQL DB) |
| Auth | None. Auth0 validation lives in `maestria-api-gateway` only. |
| Media backend | MinIO from `maestria-infra` (`AWS_S3_ENDPOINT=http://minio:9000`) |

## Local development

```bash
# 1. Start shared infra (MinIO + postgres + rabbitmq on maestria_network)
docker network create maestria_network
docker compose -f <maestria-infra>/docker-compose.yml up -d

# 2. Start this service
docker compose up --build
```

The service expects `media.proto` at `contracts/media.proto` (default
`PROTO_PATH=contracts`) or at whatever `PROTO_PATH` you set in the
environment. Raw `docker run` is self-bootstrapping: the Dockerfile
copies `contracts/` to `/app/protos/` and `main.ts` falls back to
`/app/protos` when `PROTO_PATH` is unset.

## Build

```bash
npm run build
```

Produces `dist/main.js` ready to run with `node dist/main`.

## Docker

```bash
docker compose up --build
```

The standalone image:

- Listens on `:50053`.
- Reads protos from `/app/protos/` (populated from `contracts/` at
  build time).
- Connects to MinIO at `http://minio:9000` on the external
  `maestria_network` (set via `AWS_S3_ENDPOINT`).
- Joins the external `maestria_network` from `maestria-infra`.

## CI

`.github/workflows/ci.yml` runs:

1. `npm ci` — install dependencies.
2. `npm run lint` — placeholder lint that the structural test suite
   covers.
3. `npm test` — `jest` unit tests + the structural `autonomy.test.js`
   and `contracts-sync.test.js` suites.
4. `docker build` — standalone image build.
5. Boot smoke test — starts the image, opens a TCP socket on 50053,
   confirms the gRPC port is listening.

## Contract sync

`contracts/media.proto` and `contracts/index.ts` are byte-equal mirrors
of the source files in
[maestria-grpc-contracts](https://github.com/test-microservicios/maestria-grpc-contracts).
`test/contracts-sync.test.js` enforces that locally.

## Repository layout

```
maestria-media-service/
├── contracts/              # media.proto + catalog.proto (for CATALOG_SERVICE client) + generated index.ts (local copy)
├── src/                    # NestJS source
│ ├── main.ts               # proto path -> join(cwd, 'contracts')
│ ├── app.module.ts         # gRPC client -> CATALOG_SERVICE (catalog.proto)
│ ├── app.controller.ts     # gRPC controller
│ ├── app.controller.spec.ts
│ ├── app.service.ts
│ └── media.service.ts      # S3 presigner + catalog handback
├── test/                   # jest test suites (autonomy + contracts-sync)
├── Dockerfile              # standalone (no monorepo prefix paths)
├── docker-compose.yml      # joins external maestria_network
├── .github/workflows/ci.yml
└── README.md
```
