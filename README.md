# KhmerBank v2 — MySQL-Backed Banking UI

A full-stack upgrade of the KhmerBank prototype-inheritance demo.

## Stack
- **Frontend**: Vanilla JS (prototype/inheritance pattern), CSS, HTML
- **Backend**: Node.js + Express
- **Database**: MySQL (via `mysql2`)

## Quick Start

### 1. Database
```bash
mysql -u root -p < schema.sql
```

### 2. Environment
```bash
cp .env.example .env
# Edit .env with your MySQL credentials
```

### 3. Install & Run
```bash
npm install
npm start
# → http://localhost:3000
```

For development with auto-reload:
```bash
npm run dev
```

## Project Structure
```
khmerbank/
├── config/
│   └── db.js            # MySQL connection pool
├── routes/
│   └── accounts.js      # REST API routes
├── public/
│   ├── index.html       # SPA shell
│   ├── bank.js          # Frontend logic (prototype/class pattern)
│   └── style.css        # Dark theme UI
├── schema.sql           # DB init script
├── server.js            # Express entry point
├── package.json
└── .env.example
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET    | `/api/accounts` | List all accounts |
| GET    | `/api/accounts/:id/transactions` | Statement for account |
| POST   | `/api/accounts/:id/deposit` | `{ amount }` |
| POST   | `/api/accounts/:id/withdraw` | `{ amount }` |
| POST   | `/api/accounts/:id/interest` | Apply interest (savings only) |

## Offline / Demo Mode
If MySQL is unreachable, the frontend automatically falls back to in-memory demo accounts (no persistence). The DB status indicator in the header shows connection state.
