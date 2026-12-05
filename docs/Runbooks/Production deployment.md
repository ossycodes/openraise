# Production deployment

OpenRaise can run on one Linux host with Docker Engine and the Docker Compose
plugin. Put a TLS reverse proxy (such as Caddy, nginx or a managed load balancer)
in front of the web service. Keep PostgreSQL, Redis and the API on the private
Compose network; only publish the web service.

## First deployment

1. Clone the repository and check out the release or commit you intend to run.
2. Copy `.env.production.example` to `.env`. Set `POSTGRES_USER`, `POSTGRES_PASSWORD`,
   `POSTGRES_DB`, `WEB_URL`, `API_URL`, `JWT_SECRET`, `RATE_LIMIT_RELAY_SECRET`,
   and production storage credentials/URLs. Generate secrets with
   `openssl rand -base64 48`; use unique values per deployment. Never commit
   `.env` or paste secrets into support requests.
3. Set `WEB_URL` to the public HTTPS origin. Set `API_URL` to the internal
   `http://api:4000` for server-side web requests. Configure
   `STORAGE_PUBLIC_URL` as a browser-reachable HTTPS bucket/CDN URL, and set
   `STORAGE_ENDPOINT`, bucket and access credentials for an S3-compatible
   service. Do not use the development SeaweedFS credentials in production.
4. Configure SMTP and any desired payment, Google sign-in, KYC or AI provider
   credentials. Leave payments disabled until valid production webhook URLs
   and provider credentials have been configured.
5. Start the stack with `docker compose -f docker-compose.prod.yml up -d --build`.
   The API applies Prisma migrations before starting. Check
   `docker compose -f docker-compose.prod.yml ps` and
   `docker compose -f docker-compose.prod.yml logs -f api`.
6. Point the TLS proxy to `127.0.0.1:3000` (or the chosen `WEB_PORT`). Configure
   the payment and KYC providers' webhook/callback URLs to the public API host.

To upgrade, back up the database, check out the new release, then run the same
`up -d --build` command. Migrations run during API startup. Roll back by
restoring the database backup and previous application release together; do not
run an older app against a newer schema unless the release notes say it is safe.

## PostgreSQL backup and restore

Make a compressed custom-format backup:

```sh
docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc > "openraise-$(date -u +%Y%m%dT%H%M%SZ).dump"
```

Store backups encrypted off-host, restrict access, and periodically verify a
restore. To restore, stop the API and web services, then restore into the
intended database (this replaces its contents):

```sh
docker compose -f docker-compose.prod.yml stop api web
cat openraise-backup.dump | docker compose -f docker-compose.prod.yml exec -T postgres \
  pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner
docker compose -f docker-compose.prod.yml up -d api web
```

Back up object storage separately; database backups do not include uploaded
campaign images or identity documents. Redis is used for queues and rate limits,
not as the source of financial records. PostgreSQL and object-storage backup
retention must follow the operator's privacy and regulatory requirements.
