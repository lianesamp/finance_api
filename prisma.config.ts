import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  // Migrations need the UNPOOLED (direct) connection.
  // The pooled URL goes through PgBouncer which breaks migration transactions.
  // Like running `php artisan migrate` directly against the DB, not through a pool.
  datasource: {
    // Use unpooled (direct) connection for migrations if available,
    // otherwise fall back to DATABASE_URL.
    url: process.env["DATABASE_URL_UNPOOLED"] ?? env("DATABASE_URL"),
  },
});
