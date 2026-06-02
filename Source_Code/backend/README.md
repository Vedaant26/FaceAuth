# FaceAuth Backend

This Express backend provides auth and sync endpoints for the FaceAuth project.

## Setup (local)

1. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `PORT`.

2. Install dependencies:

```bash
cd Source_Code/backend
npm install
```

3. Generate Prisma client and run migrations:

```bash
# generate client
npx prisma generate

# create migration and apply (you will be prompted)
npx prisma migrate dev --name init
```

4. Seed an admin user (optional):

```bash
# optionally set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD
npm run seed
```

5. Start the server in development:

```bash
npm run dev
# server will run on http://localhost:4000 by default
```

## API

- `POST /auth/login` - body: `{ email, password }` → returns `{ accessToken, refreshToken, role, email }`
- `POST /auth/refresh` - body: `{ refreshToken }` → returns `{ accessToken }`
- `POST /auth/logout` - body: `{ refreshToken }` → invalidates refresh token

- `POST /api/workers` - protected (ADMIN) - payload matches frontend sync
- `POST /api/attendance` - protected (ADMIN|SUPERVISOR)
- `PUT /api/attendance/review` - protected (ADMIN|SUPERVISOR)

## Deployment

This app can be deployed to Render or Railway. Ensure `DATABASE_URL`, `JWT_SECRET`, and `REFRESH_TOKEN_SECRET` are set in the service environment.
