# dispatch-board

City of Redcedar Utilities field dispatch is a local demo for a fictional municipal utility. Dispatchers open water and electric work orders, assign a crew, and crew leads advance the job from the field. The board keeps the result after reload.

![Redcedar CAD desk](docs/demo.gif)

## Run locally

```bash
docker compose up --build
```

- Web: http://localhost:3000
- API: http://localhost:8080
- Postgres: localhost:5432

## Demo accounts

Password for every account is `redcedar`.

| Username | Role |
|---|---|
| `dispatch` | Dispatcher |
| `crew` | Crew lead |
| `supervisor` | Supervisor |

## Demo path

1. Sign in as `dispatch` from the CAD desk and open a work order.
2. Select the job pin and dispatch a crew whose trade matches the job.
3. Check out, then sign in as `crew`.
4. Mark the assigned job in progress, then complete it.
5. Reload the page and confirm the work order stays `COMPLETE`.

## Tests

```bash
cd api && mvn test
```

See [docs/architecture.md](docs/architecture.md) for the product design.
