# ledger

Reference version of `ledger`, the application built step by step in the labs of **Software Management & Development** (IE University, MFT & MCSDI). The labs and notes are at [ami232/ie-smd](https://github.com/ami232/ie-smd).

Personal finance application with a command-line interface, REST API, and responsive web dashboard, supporting SQLite and PostgreSQL.

## Versions

Each tag is the state of the project **at the start of a session**, which is also the solution of the previous lab:

| Tag | Start of | Contents |
|---|---|---|
| `s05-start` | session 5 (Git) | the result of Lab 4: Python 3.14 project with uv, `rich` for the table, Ruff as a development dependency, a VS Code debug configuration |

If you fall behind, copy the files of the tag for your session into your own repository (on GitHub: switch to the tag, then **Code → Download ZIP**). Don't fork or clone this repository as your own: your repository must have your own history.

## Run it

```bash
uv run ledger balance
uv run ledger spending
```
## Roadmap

- [x] Monthly financial reports
- [x] SQLAlchemy database persistence
- [x] REST API with FastAPI
- [x] Responsive financial dashboard
- [x] Automated tests and continuous integration
- [x] Docker Compose with PostgreSQL and nginx
- [ ] Additional financial visualizations
- [ ] Advanced transaction editing and analytics


## Web dashboard

Ledger includes a responsive personal finance dashboard built with HTML,
CSS, and vanilla JavaScript.

The dashboard communicates with the FastAPI backend and provides:

- Account balances retrieved from the database.
- A transaction table with search and account filtering.
- A form for creating new transactions.
- Transaction deletion with confirmation.
- Automatic refresh of balances after changes.
- Input validation and clear error messages.
- A responsive layout for desktop and smaller screens.

The frontend files are located in `frontend/`:

- `index.html` — dashboard layout and transaction form.
- `style.css` — styling and responsive design.
- `app.js` — API requests and user interactions.
- `config.js` — API base URL configuration.

### Running the frontend locally

Start the FastAPI backend:

```bash
uv run fastapi dev src/ledger/api.py
```

In a second terminal, start the frontend:

```bash
uv run python -m http.server 5500 --directory frontend
```

Open http://localhost:5500 in your browser.

The API documentation is available at http://localhost:8000/docs.

## REST API

The backend is implemented with FastAPI and SQLAlchemy.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/accounts` | Retrieve account balances |
| GET | `/api/transactions` | List transactions, with optional filters |
| GET | `/api/transactions/{id}` | Retrieve a transaction |
| POST | `/api/transactions` | Create a transaction |
| DELETE | `/api/transactions/{id}` | Delete a transaction |
| GET | `/api/reports/spending` | Spending by category |
| GET | `/api/reports/months` | Monthly net changes |

Pydantic validates incoming data, while SQLAlchemy manages database
operations. Monetary amounts use Decimal in Python and are stored
as integer cents to avoid floating-point rounding problems.

## Docker Compose

The application can run using Docker Compose with three services:

| Service | Technology | Purpose | Port |
|---|---|---|---|
| web | nginx | Serves the frontend | 8080 |
| api | FastAPI | Handles HTTP requests | 8000 |
| db | PostgreSQL 18 | Stores accounts and transactions | 5432 |

PostgreSQL uses a named Docker volume to keep data between container
restarts. The API waits for the database health check before starting.

### Requirements

- Docker Desktop or Docker Engine with Docker Compose.
- Python 3.14 and uv for local development.

### Starting the application

1. Clone the repository and enter the project directory.
2. Create your local environment file:

```bash
cp .env.example .env
```

3. Edit `.env` and replace the example PostgreSQL password with a
   strong password. Do not commit this file.
4. Start the application:

```bash
docker compose up --build -d
```

5. Open the dashboard:

http://localhost:8080

The FastAPI documentation is available at:

http://localhost:8000/docs

### Importing sample transactions

On a fresh PostgreSQL database, import the sample transactions:

```bash
docker compose run --rm --no-deps \
  -v "$PWD/data:/app/data:ro" \
  api ledger import data/transactions.csv
```

The importer appends transactions, so run this only once for a fresh
database to avoid duplicates.

### Stopping and restarting

Stop the application:

```bash
docker compose down
```

Restart:

```bash
docker compose up -d
```

The PostgreSQL data is preserved through the named volume.

Warning: `docker compose down -v` removes the database volume
and its stored transactions.

## Configuration

Application settings are defined in `src/ledger/settings.py`.

| Variable | Purpose | Local default |
|---|---|---|
| `DATABASE_URL` | SQLAlchemy database connection | `sqlite:///ledger.db` |
| `CORS_ORIGINS` | Allowed browser origins | `http://localhost:5500,http://127.0.0.1:5500` |
| `POSTGRES_PASSWORD` | PostgreSQL password used by Docker Compose | Set in `.env` |

Local development uses SQLite by default. Docker Compose configures
PostgreSQL using the `postgresql+psycopg` driver.

The `.env` file is excluded from Git to protect local credentials.

## Testing and code quality

The project uses pytest for automated testing and Ruff for
linting and formatting.

Run all automated tests:

```bash
uv run pytest -q
```

Run the linting and formatting checks:

```bash
uv run ruff check .
uv run ruff format --check .
```

The test suite includes financial calculations, database operations,
REST API functionality, input validation, and CORS behavior.

GitHub Actions runs the checks automatically on pull requests and
pushes to `main`.

## Project structure

```text
smd-app/
├── .github/workflows/ci.yml
├── data/
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── config.js
│   └── app.js
├── src/ledger/
│   ├── api.py
│   ├── cli.py
│   ├── db.py
│   ├── models.py
│   ├── reports.py
│   ├── settings.py
│   └── storage.py
├── tests/
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .env.example
├── pyproject.toml
├── uv.lock
└── README.md
```

## Checkpoint history

- `cp2` — Python package refactoring, reporting, and SQLAlchemy database.
- `cp3` — FastAPI REST API, pytest tests, GitHub Actions, and branch protection.
- `cp4` — Responsive frontend, Docker Compose, PostgreSQL, nginx, and persistent storage.

## Author
<madsarne8-sketch>, <mads.myklebust@student.ie.edu>
