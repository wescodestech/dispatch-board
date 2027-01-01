"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { api, Session } from "../lib/api";

type District = { id: string; name: string };
type Crew = {
  id: string;
  name: string;
  trade: string;
  status: string;
  district: District;
};
type StatusEvent = { id: string; status: string; actorName: string; note: string };
type WorkOrder = {
  id: string;
  number: string;
  trade: string;
  priority: string;
  address: string;
  summary: string;
  status: string;
  district: District;
  assignment?: { crew: Crew; dispatcherName: string } | null;
  statusEvents: StatusEvent[];
};

const COLUMNS = [
  { key: "OPEN", label: "Open" },
  { key: "ASSIGNED", label: "Assigned" },
  { key: "IN_PROGRESS", label: "In progress" },
  { key: "COMPLETE", label: "Complete" },
];

export default function HomePage() {
  const [session, setSession] = useState<Session | null>(null);
  const [username, setUsername] = useState("dispatch");
  const [password, setPassword] = useState("redcedar");
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [crews, setCrews] = useState<Crew[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [error, setError] = useState("");
  const [selectedCrews, setSelectedCrews] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});

  async function refresh(token: string) {
    const [nextOrders, nextCrews, nextDistricts] = await Promise.all([
      api<WorkOrder[]>("/work-orders", {}, token),
      api<Crew[]>("/crews", {}, token),
      api<District[]>("/districts", {}, token),
    ]);
    setOrders(nextOrders);
    setCrews(nextCrews);
    setDistricts(nextDistricts);
  }

  useEffect(() => {
    const raw = window.localStorage.getItem("dispatch-session");
    if (!raw) return;
    const saved = JSON.parse(raw) as Session;
    setSession(saved);
    refresh(saved.token).catch((err: Error) => setError(err.message));
  }, []);

  const metrics = useMemo(
    () => ({
      open: orders.filter((item) => item.status === "OPEN").length,
      assigned: orders.filter((item) => item.status === "ASSIGNED").length,
      active: orders.filter((item) => item.status === "IN_PROGRESS").length,
      complete: orders.filter((item) => item.status === "COMPLETE").length,
    }),
    [orders],
  );

  async function login(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const next = await api<Session>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      window.localStorage.setItem("dispatch-session", JSON.stringify(next));
      setSession(next);
      await refresh(next.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    }
  }

  async function createOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      await api(
        "/work-orders",
        {
          method: "POST",
          body: JSON.stringify({
            trade: String(form.get("trade")),
            priority: String(form.get("priority")),
            address: String(form.get("address")),
            district: String(form.get("district")),
            summary: String(form.get("summary")),
          }),
        },
        session.token,
      );
      formElement.reset();
      await refresh(session.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create work order");
    }
  }

  function matchingCrews(order: WorkOrder) {
    return crews.filter(
      (crew) => crew.trade === order.trade && crew.district.id === order.district.id,
    );
  }

  async function assign(order: WorkOrder) {
    if (!session) return;
    const crewId = selectedCrews[order.id] || matchingCrews(order)[0]?.id;
    if (!crewId) {
      setError("No matching crew is available for that trade and district.");
      return;
    }
    try {
      await api(
        `/work-orders/${order.id}/assign`,
        { method: "POST", body: JSON.stringify({ crewId }) },
        session.token,
      );
      await refresh(session.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not assign crew");
    }
  }

  async function advance(order: WorkOrder, status: string) {
    if (!session) return;
    try {
      await api(
        `/work-orders/${order.id}/status`,
        {
          method: "POST",
          body: JSON.stringify({
            status,
            note: notes[order.id] || (status === "COMPLETE" ? "Restored service." : "Crew on site."),
          }),
        },
        session.token,
      );
      await refresh(session.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status");
    }
  }

  if (!session) {
    return (
      <div className="login-shell">
        <section className="login-brand">
          <div className="brand-mark">
            <span />
            City of Redcedar Utilities
          </div>
          <div>
            <h1>Field work, assigned from one board.</h1>
            <p>Water and electric jobs, crews, and closeout for the municipal desk.</p>
          </div>
          <p className="muted">Demo accounts: dispatch, crew, supervisor</p>
        </section>
        <section className="login-panel">
          <form className="login-card" onSubmit={login}>
            <h2>Sign in</h2>
            <p className="muted">Use the seeded dispatch accounts. Password: redcedar</p>
            <label>
              Username
              <input value={username} onChange={(event) => setUsername(event.target.value)} />
            </label>
            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <div style={{ marginTop: 22 }}>
              <button className="primary" type="submit">
                Enter the board
              </button>
            </div>
            {error ? <p className="error">{error}</p> : null}
          </form>
        </section>
      </div>
    );
  }

  const canCreate = session.user.role !== "CREW_LEAD";
  const canAssign = session.user.role !== "CREW_LEAD";
  const canAdvance = session.user.role !== "DISPATCHER";

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-mark">
          <span />
          Redcedar
        </div>
        <h1>Dispatch</h1>
        <div className="role-chip">{session.user.role.replace("_", " ")}</div>
        <p className="muted">{session.user.displayName}</p>
        <div className="unit-list">
          {crews.map((crew) => (
            <div className="unit-chip" key={crew.id}>
              <strong>{crew.name}</strong>
              <span className="muted">
                {crew.trade} · {crew.district.name} · {crew.status}
              </span>
            </div>
          ))}
        </div>
      </aside>

      <section className="workspace">
        <div className="topbar">
          <div>
            <p className="muted">Municipal utilities</p>
            <h1 className="app-title">Field board</h1>
          </div>
          <button
            className="ghost"
            type="button"
            onClick={() => {
              window.localStorage.removeItem("dispatch-session");
              setSession(null);
            }}
          >
            Sign out
          </button>
        </div>

        <div className="metrics">
          <div className="metric">
            <span>Open</span>
            <strong>{metrics.open}</strong>
          </div>
          <div className="metric">
            <span>Assigned</span>
            <strong>{metrics.assigned}</strong>
          </div>
          <div className="metric">
            <span>In progress</span>
            <strong>{metrics.active}</strong>
          </div>
          <div className="metric">
            <span>Complete</span>
            <strong>{metrics.complete}</strong>
          </div>
        </div>

        {canCreate ? (
          <form className="panel" onSubmit={createOrder}>
            <h2>Open a work order</h2>
            <div className="create-grid">
              <label>
                Trade
                <select name="trade" defaultValue="water">
                  <option value="water">water</option>
                  <option value="electric">electric</option>
                </select>
              </label>
              <label>
                District
                <select name="district" defaultValue={districts[0]?.name || "North"}>
                  {districts.map((district) => (
                    <option key={district.id} value={district.name}>
                      {district.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Address
                <input name="address" placeholder="418 Cedar Ave" required />
              </label>
              <label>
                Priority
                <select name="priority" defaultValue="urgent">
                  <option value="routine">routine</option>
                  <option value="urgent">urgent</option>
                  <option value="emergency">emergency</option>
                </select>
              </label>
              <label className="summary-field">
                Summary
                <input name="summary" placeholder="Water main leak at the curb stop" required />
              </label>
              <button className="primary" type="submit">
                Create
              </button>
            </div>
            {error ? <p className="error">{error}</p> : null}
          </form>
        ) : error ? (
          <p className="error">{error}</p>
        ) : null}

        <div className="board">
          {COLUMNS.map((column) => (
            <section className="column" key={column.key}>
              <h2>{column.label}</h2>
              {orders
                .filter((order) => order.status === column.key)
                .map((order) => {
                  const crewOptions = matchingCrews(order);
                  return (
                    <article className="request-card" key={order.id}>
                      <header>
                        <strong>{order.number}</strong>
                        <span className={`pill ${order.priority}`}>{order.priority}</span>
                      </header>
                      <div className="route">
                        <span>{order.address}</span>
                        <span>{order.district.name}</span>
                      </div>
                      <p className="summary">{order.summary}</p>
                      <span className={`pill ${order.status.toLowerCase()}`}>{column.label}</span>
                      {order.assignment ? (
                        <p className="handoff-note">
                          {order.assignment.crew.name} · assigned by {order.assignment.dispatcherName}
                        </p>
                      ) : null}
                      {order.status === "OPEN" && canAssign ? (
                        <div className="actions" style={{ marginTop: 14 }}>
                          <select
                            value={selectedCrews[order.id] || crewOptions[0]?.id || ""}
                            onChange={(event) =>
                              setSelectedCrews((current) => ({
                                ...current,
                                [order.id]: event.target.value,
                              }))
                            }
                          >
                            {crewOptions.map((crew) => (
                              <option key={crew.id} value={crew.id}>
                                {crew.name}
                              </option>
                            ))}
                          </select>
                          <button className="primary" type="button" onClick={() => assign(order)}>
                            Assign
                          </button>
                        </div>
                      ) : null}
                      {order.status === "ASSIGNED" && canAdvance ? (
                        <div style={{ marginTop: 14 }}>
                          <textarea
                            value={notes[order.id] || ""}
                            placeholder="Field note"
                            onChange={(event) =>
                              setNotes((current) => ({
                                ...current,
                                [order.id]: event.target.value,
                              }))
                            }
                          />
                          <button
                            className="primary"
                            type="button"
                            onClick={() => advance(order, "IN_PROGRESS")}
                          >
                            Mark in progress
                          </button>
                        </div>
                      ) : null}
                      {order.status === "IN_PROGRESS" && canAdvance ? (
                        <div style={{ marginTop: 14 }}>
                          <textarea
                            value={notes[order.id] || ""}
                            placeholder="Closeout note"
                            onChange={(event) =>
                              setNotes((current) => ({
                                ...current,
                                [order.id]: event.target.value,
                              }))
                            }
                          />
                          <button
                            className="primary"
                            type="button"
                            onClick={() => advance(order, "COMPLETE")}
                          >
                            Complete job
                          </button>
                        </div>
                      ) : null}
                      {order.statusEvents.map((event) => (
                        <p className="handoff-note" key={event.id}>
                          {event.actorName}: {event.status.replace("_", " ")}
                          {event.note ? ` · ${event.note}` : ""}
                        </p>
                      ))}
                    </article>
                  );
                })}
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
