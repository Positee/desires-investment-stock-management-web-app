# Desires Investment Limited: Stock Management

A web app for Desires Investment Limited that tracks products, stock, sales, purchases, customers and suppliers. It is one Next.js app backed by a Neon Postgres database, and it is hosted on Vercel.

## What you need

- Node 22 (pinned in `.nvmrc`). Node 20 won't work, because the database driver needs the WebSocket support built into Node 22.
- A Neon Postgres database. See [Getting a database](#getting-a-database).

## Setting up

1. Install the dependencies:

   ```sh
   nvm use
   npm install
   ```

2. Copy the example environment file:

   ```sh
   cp .env.example .env.local
   ```

3. Fill in `.env.local`:

   | Key                     | Value                                                                              |
   | ----------------------- | ---------------------------------------------------------------------------------- |
   | `DATABASE_URL`          | The **pooled** Neon connection string. The app uses this one.                      |
   | `DATABASE_URL_UNPOOLED` | The **direct** Neon connection string. Migrations use this one.                    |
   | `BETTER_AUTH_SECRET`    | A random string you generate yourself, for example with `openssl rand -base64 32`. |
   | `BETTER_AUTH_URL`       | `http://localhost:3000`                                                            |

   `.env.local` is ignored by git. Never commit it or share it, because it holds your database password and the secret that signs logins.

4. Create the tables:

   ```sh
   npm run db:migrate
   ```

5. Create the first account. The script asks for a name, username, email and password, and it only works while the database has no super admin yet. Everyone else is added from inside the app, because there is no public sign-up.

   ```sh
   npm run create-super-admin
   ```

6. Start the app and open http://localhost:3000:

   ```sh
   npm run dev
   ```

## Getting a database

Each developer uses their own database, never the live one. You can get one in either of these ways:

- **Your own Neon project.** Sign up at [neon.tech](https://neon.tech) (the free tier is enough), create a project, and open **Connect** on the project dashboard. With **Connection pooling** on, the string goes in `DATABASE_URL`. With it off, the string goes in `DATABASE_URL_UNPOOLED`. The database starts empty.
- **A branch of the team's database.** Ask the project owner to create a Neon branch for you. A branch is a copy of the data that you can change without affecting the live app. Its connection strings go in the same two keys.

The free tier pauses when idle, so the first request after a quiet period takes a few seconds.

## Commands

| Command                                  | What it does                                                |
| ---------------------------------------- | ----------------------------------------------------------- |
| `npm run dev`                            | Starts the app locally                                      |
| `npm run build`                          | Builds the app for production                               |
| `npm run lint`                           | Runs ESLint                                                 |
| `npx vitest run`                         | Runs the unit tests once                                    |
| `npm run db:generate -- --name <change>` | Creates a migration in `drizzle/` from changes to `src/db/` |
| `npm run db:migrate`                     | Applies pending migrations to the database in `.env.local`  |
| `npm run create-super-admin`             | Creates the first super admin                               |
| `npm run reset-password`                 | Sets a new password for an account and signs it out         |

## Deployment

Vercel builds and deploys the `main` branch. The four keys above are set in the Vercel project under **Environment Variables**. There, `BETTER_AUTH_URL` is the site's own address instead of localhost. Migrations don't run on deploy. Apply them with `npm run db:migrate` against the production database before you merge a change that needs them.
