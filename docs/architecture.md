# dispatch-board

City of Redcedar Utilities field dispatch. Dispatchers assign water and electric work orders to crews, watch SLA clocks, and reserve parts against a job.

## Users

- Dispatcher: creates and assigns work orders
- Crew lead: updates job status from the field
- Supervisor: reviews SLA breaches and daily closeout

## Domain

- Districts and service addresses
- Crews, skills, and shift coverage
- Work orders with priority, trade, and SLA
- Assignments and status history
- Parts catalog for truck stock, not a product catalog
- Daily closeout report

## Containers

| Service | Image / build | Responsibility |
|---|---|---|
| `db` | `postgres:16` | Work orders, crews, parts, audit rows |
| `api` | Java 21 Spring Boot | Auth, dispatch rules, SLA calculation, REST API |
| `web` | Next.js | Dispatcher board, crew lead queue, supervisor report |

Compose starts all three. The API waits for Postgres readiness, runs Flyway migrations, then serves `/health` and `/ready`.

## API surface

- `POST /auth/login`
- `GET/POST /work-orders`
- `POST /work-orders/{id}/assign`
- `POST /work-orders/{id}/status`
- `GET /crews`
- `GET /crews/{id}/coverage`
- `POST /work-orders/{id}/parts`
- `GET /reports/sla`
- `GET /reports/closeout`

## Frontend

- Dispatcher board with unassigned, assigned, and breached columns
- Work order detail with assignment and parts
- Crew coverage view
- Supervisor SLA and closeout pages

## Data

Core tables: `users`, `crews`, `crew_skills`, `districts`, `work_orders`, `assignments`, `status_events`, `parts`, `part_reservations`, `audit_events`.

## Security

- Session or JWT login
- Dispatcher, crew lead, and supervisor roles
- Crew leads can update only assigned jobs
- Every assignment and status change writes an audit row

## AWS later

RDS for Postgres, ECS for `api` and `web`, Secrets Manager for DB credentials, CloudWatch logs. No cluster is required for the local demo.

## Roadmap

1. **M0 Foundation** — Compose, Spring Boot health, Flyway, seed crews and districts, CI
2. **M1 Core records** — login, crews, work orders, audit log
3. **M2 Dispatch workflow** — assign, status, SLA clock, parts reservation
4. **M3 Controls and reporting** — role gates, SLA report, closeout export
5. **M4 AWS readiness** — env config, RDS notes, image publish checklist

## Backlog

### M0
- Create the three-container Compose file
- Add Spring Boot `/health` and `/ready`
- Add Flyway and seed data
- Add GitHub Actions build and test

### M1
- Add login and role claims
- CRUD for crews and work orders
- Write audit events on create and update

### M2
- Assign a crew by skill and district
- Advance job status from the crew lead view
- Start and breach SLA clocks
- Reserve and release parts

### M3
- Restrict supervisor reports by role
- SLA breach dashboard
- Daily closeout CSV

### M4
- Document RDS and ECS variables
- Add S3-ready attachment interface for job photos
- Publish a local-to-AWS runbook
