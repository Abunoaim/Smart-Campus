# Smart Campus — Simplified Full-Stack Project

A beginner-friendly university project built with React, Express and MongoDB. It keeps the main campus workflows and removes the extra infrastructure from the original application.

> **Emergency reports are simulated for academic demonstration only. They do not contact real emergency services or dispatch responders.**

## Included modules

1. **Authentication** — student registration, login and role-based access.
2. **Resources** — browse campus resources; administrators can add or remove entries.
3. **Bookings** — request a resource and approve or reject requests.
4. **Emergency reports** — submit simulated reports and update their status.
5. **Maintenance** — submit repair requests, assign staff and update progress.
6. **Dashboard** — simple counts for the main modules.

### Roles

- **Student:** browse resources, request bookings, submit emergency reports and maintenance requests.
- **Teacher:** student permissions plus review booking requests.
- **Admin:** manage resources, review bookings, update emergency reports and assign maintenance tasks.
- **Staff:** view assigned maintenance tasks and update their progress; view and update simulated emergency reports.

## Technology

- Frontend: React 18 + Vite 4
- Backend: Node.js + Express 4
- Database: MongoDB Atlas + Mongoose
- Authentication: JWT + bcryptjs

The dependency versions are intentionally kept compatible with the existing Node.js 16.20.2 environment.

## 1. Configure MongoDB Atlas

1. Create a free MongoDB Atlas cluster.
2. Create a database user and password under **Database Access**.
3. Under **Network Access**, add your current IP address. For a temporary local test only, Atlas also supports allowing `0.0.0.0/0`; do not leave that open for a public deployment.
4. Select **Connect → Drivers → Node.js** and copy the connection string.
5. Replace the username, password and cluster host in the connection string. If your password contains characters such as `@`, `#`, `/` or `:`, URL-encode those characters.

## 2. Configure the backend

From the project root:

```bash
cp backend/.env.example backend/.env
```

Open `backend/.env` and set the real Atlas connection string:

```env
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb+srv://YOUR_USER:YOUR_PASSWORD@YOUR_CLUSTER/smart_campus?retryWrites=true&w=majority
JWT_SECRET=PASTE_A_RANDOM_SECRET_HERE
```

Generate a secret in Terminal:

```bash
openssl rand -hex 32
```

Paste the generated value after `JWT_SECRET=`. Do not share or commit `backend/.env`.

**Important:** The old project used `MONGO_URI` in its environment file, but its backend expected `MONGODB_URI`. This simplified backend accepts either name, but the example uses `MONGODB_URI` to keep one standard.

## 3. Install dependencies

Run these commands from the project root:

```bash
npm --prefix backend install
npm --prefix frontend install
```

## 4. Add demo data

Make sure Atlas is configured, then run:

```bash
npm run seed
```

The seed script creates four demo accounts and a few sample resources. Existing accounts and resources are left unchanged.

| Role | Email | Password |
|---|---|---|
| Admin | `admin@campus.edu` | `Campus@123` |
| Teacher | `teacher@campus.edu` | `Campus@123` |
| Student | `student@campus.edu` | `Campus@123` |
| Staff | `staff@campus.edu` | `Campus@123` |

These are demonstration credentials. Change them before using the application outside a local academic demo.

## 5. Run the application

Open two Terminal windows.

**Terminal 1 — backend:**

```bash
npm run backend
```

The API runs at `http://localhost:5000/api`.

**Terminal 2 — frontend:**

```bash
npm run frontend
```

Open `http://localhost:5173` in your browser.

Check the database connection at:

```text
http://localhost:5000/api/health
```

A successful response contains:

```json
{
  "status": "ok",
  "database": "connected"
}
```

## Build the frontend

From the project root:

```bash
npm run build
```

The production frontend files are created in `frontend/dist/`.

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a student account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Get the current user |
| GET / POST / DELETE | `/api/resources` | Browse and manage resources |
| GET / POST | `/api/bookings` | List and request bookings |
| PATCH | `/api/bookings/:id/status` | Approve or reject a booking |
| GET / POST | `/api/emergencies` | List and submit simulated reports |
| PATCH | `/api/emergencies/:id/status` | Update a simulated report |
| GET / POST | `/api/maintenance` | List and submit maintenance requests |
| PATCH | `/api/maintenance/:id` | Assign staff or update progress |
| GET | `/api/dashboard` | Get dashboard counts |
| GET | `/api/health` | Check API and database status |

## Notes / limitations

- This is a teaching/demo application, not a production campus operations system.
- Booking overlap checks are intentionally straightforward and are not designed for high-concurrency production use.
- Emergency reports are always marked as simulated.
- Public registration creates student accounts only. Use the seed script to create the demo teacher, administrator and staff accounts.
- Uploaded files, email, Socket.IO, advanced analytics, CSV exports and password-reset workflows have been removed.
