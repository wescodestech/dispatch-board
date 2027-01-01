"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import {
  COLUMNS,
  PRIORITY_RANK,
  clockTime,
  initials,
  relativeTime,
  roleLabel,
  titleCase,
} from "../lib/format";
import type { Crew, District, Session, WorkOrder } from "../lib/types";
import { IconClock, IconClose, IconPin, IconPlus, IconSearch, TradeIcon } from "./icons";

const DEMO_ACCOUNTS = [
  { username: "dispatch", role: "Dispatcher", name: "Dana Ruiz", blurb: "Open and assign jobs" },
  { username: "crew", role: "Crew lead", name: "Ellis Grant", blurb: "Advance field work" },
  { username: "supervisor", role: "Supervisor", name: "Priya Shah", blurb: "Watch the whole desk" },
];

const LOGIN_SLIDES = [
  "/login/01-hydrant-crew.jpg",
  "/login/02-hydrant-street.jpg",
  "/login/03-pipe-leak.jpg",
  "/login/04-underground.jpg",
  "/login/05-linemen.jpg",
  "/login/06-pole-crew.jpg",
  "/login/07-transformer.jpg",
  "/login/08-storm-crew.jpg",
];

export default function HomePage() {
  const [session, setSession] = useState<Session | null>(null);
  const [username, setUsername] = useState("dispatch");
  const [password, setPassword] = useState("redcedar");
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [crews, setCrews] = useState<Crew[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [tradeFilter, setTradeFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [attentionOnly, setAttentionOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [crewFilter, setCrewFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCrews, setSelectedCrews] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [now, setNow] = useState(() => new Date());
  const [draftTrade, setDraftTrade] = useState("water");
  const [draftPriority, setDraftPriority] = useState("urgent");
  const [slide, setSlide] = useState(0);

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
    try {
      const saved = JSON.parse(raw) as Session;
      setSession(saved);
      setLoading(true);
      refresh(saved.token)
        .catch((err: Error) => setError(err.message))
        .finally(() => setLoading(false));
    } catch {
      window.localStorage.removeItem("dispatch-session");
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (session) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setSlide((current) => (current + 1) % LOGIN_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [session]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedId(null);
        setCreateOpen(false);
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("board-search")?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const filteredOrders = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders
      .filter((order) => {
        if (tradeFilter !== "all" && order.trade !== tradeFilter) return false;
        if (districtFilter !== "all" && order.district.name !== districtFilter) return false;
        if (priorityFilter !== "all" && order.priority !== priorityFilter) return false;
        if (
          attentionOnly &&
          (order.status === "COMPLETE" || (order.priority !== "urgent" && order.priority !== "emergency"))
        ) {
          return false;
        }
        if (statusFilter !== "all" && order.status !== statusFilter) return false;
        if (crewFilter !== "all") {
          const crew = crews.find((item) => item.id === crewFilter);
          if (!crew) return false;
          const assignedHere = order.assignment?.crew.id === crew.id;
          const matchesQueue = order.trade === crew.trade && order.district.id === crew.district.id;
          if (!assignedHere && !(order.status === "OPEN" && matchesQueue)) return false;
        }
        if (!needle) return true;
        const haystack = [
          order.number,
          order.address,
          order.summary,
          order.trade,
          order.priority,
          order.district.name,
          order.assignment?.crew.name ?? "",
        ]
          .join(" ")
          .toLowerCase();
        return haystack.includes(needle);
      })
      .sort((left, right) => {
        const rank = (PRIORITY_RANK[left.priority] ?? 9) - (PRIORITY_RANK[right.priority] ?? 9);
        if (rank !== 0) return rank;
        return (right.createdAt || "").localeCompare(left.createdAt || "");
      });
  }, [orders, crews, query, tradeFilter, districtFilter, priorityFilter, attentionOnly, statusFilter, crewFilter]);

  const metrics = useMemo(
    () => ({
      open: orders.filter((item) => item.status === "OPEN").length,
      assigned: orders.filter((item) => item.status === "ASSIGNED").length,
      active: orders.filter((item) => item.status === "IN_PROGRESS").length,
      complete: orders.filter((item) => item.status === "COMPLETE").length,
      urgent: orders.filter(
        (item) => item.status !== "COMPLETE" && (item.priority === "urgent" || item.priority === "emergency"),
      ).length,
    }),
    [orders],
  );

  const selectedOrder = orders.find((order) => order.id === selectedId) ?? null;
  const canCreate = session ? session.user.role !== "CREW_LEAD" : false;
  const canAssign = session ? session.user.role !== "CREW_LEAD" : false;
  const canAdvance = session ? session.user.role !== "DISPATCHER" : false;

  function matchingCrews(order: WorkOrder) {
    return crews.filter(
      (crew) => crew.trade === order.trade && crew.district.id === order.district.id,
    );
  }

  function crewLoad(crew: Crew) {
    return orders.filter(
      (order) =>
        order.assignment?.crew.id === crew.id &&
        (order.status === "ASSIGNED" || order.status === "IN_PROGRESS"),
    ).length;
  }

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
      setLoading(true);
      await refresh(next.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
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
            trade: draftTrade,
            priority: draftPriority,
            address: String(form.get("address")),
            district: String(form.get("district")),
            summary: String(form.get("summary")),
          }),
        },
        session.token,
      );
      formElement.reset();
      setCreateOpen(false);
      setNotice("Work order opened");
      await refresh(session.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create work order");
    }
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
      setNotice(`${order.number} assigned`);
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
      setNotice(status === "COMPLETE" ? `${order.number} closed out` : `${order.number} in progress`);
      await refresh(session.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update status");
    }
  }

  function signOut() {
    window.localStorage.removeItem("dispatch-session");
    setSession(null);
    setOrders([]);
    setSelectedId(null);
    setCreateOpen(false);
    setError("");
    setQuery("");
    setTradeFilter("all");
    setDistrictFilter("all");
    setPriorityFilter("all");
    setAttentionOnly(false);
    setStatusFilter("all");
    setCrewFilter("all");
  }

  if (!session) {
    return (
      <div className="login-shell">
        <section className="login-brand">
          <div className="login-photos" aria-hidden="true">
            {LOGIN_SLIDES.map((src, index) => (
              <img key={src} src={src} alt="" className={index === slide ? "active" : ""} />
            ))}
          </div>
          <div className="login-shade" aria-hidden="true" />
          <div className="brand-lockup">
            <span className="brand-orb" />
            <div>
              <p>City of Redcedar Utilities</p>
              <strong>Dispatch desk</strong>
            </div>
          </div>
          <div className="login-copy">
            <p className="eyebrow">Municipal field operations</p>
            <h1>Every leak, outage, and crew on one live board.</h1>
            <p>
              Open a work order, match the right trade and district, then follow the job from
              assignment to closeout.
            </p>
          </div>
          <div className="login-stats">
            <article>
              <span>Water</span>
              <strong>Mains, hydrants, meters</strong>
            </article>
            <article>
              <span>Electric</span>
              <strong>Outages and service calls</strong>
            </article>
            <article>
              <span>Districts</span>
              <strong>North · East · River</strong>
            </article>
          </div>
        </section>
        <section className="login-panel">
          <form className="login-card" onSubmit={login}>
            <p className="eyebrow">Secure sign in</p>
            <h2>Enter the desk</h2>
            <p className="muted">Pick a demo role or type a seeded account. Password is redcedar.</p>
            <div className="role-picks">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.username}
                  className={`role-pick ${username === account.username ? "active" : ""}`}
                  type="button"
                  onClick={() => setUsername(account.username)}
                >
                  <span>{account.role}</span>
                  <strong>{account.name}</strong>
                  <em>{account.blurb}</em>
                </button>
              ))}
            </div>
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
            <button className="primary wide" type="submit">
              Open field board
            </button>
            {error ? <p className="error">{error}</p> : null}
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup compact">
          <span className="brand-orb" />
          <div>
            <p>Redcedar</p>
            <strong>Utilities</strong>
          </div>
        </div>

        <div className="who">
          <div className="avatar">{initials(session.user.displayName)}</div>
          <div>
            <strong>{session.user.displayName}</strong>
            <span>{roleLabel(session.user.role)}</span>
          </div>
        </div>

        <div className="rail-head">
          <h2>Crews</h2>
          <button
            className={`text-btn ${crewFilter === "all" ? "active" : ""}`}
            type="button"
            onClick={() => setCrewFilter("all")}
          >
            All
          </button>
        </div>
        <div className="unit-list">
          {crews.map((crew) => {
            const load = crewLoad(crew);
            return (
              <button
                className={`unit-chip ${crew.trade} ${crewFilter === crew.id ? "active" : ""}`}
                key={crew.id}
                type="button"
                onClick={() => setCrewFilter(crewFilter === crew.id ? "all" : crew.id)}
              >
                <span className={`status-dot ${load ? "busy" : "ready"}`} />
                <span className="unit-copy">
                  <strong>{crew.name}</strong>
                  <span>
                    {titleCase(crew.trade)} · {crew.district.name}
                  </span>
                </span>
                <em>{load ? `${load} live` : "Ready"}</em>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Municipal utilities</p>
            <h1>Field board</h1>
          </div>
          <div className="topbar-tools">
            <label className="search">
              <IconSearch />
              <input
                id="board-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search jobs, streets, crews"
                aria-label="Search jobs, streets, crews"
              />
              <kbd>⌘K</kbd>
            </label>
            <div className="clock">
              <IconClock />
              {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
            </div>
            {canCreate ? (
              <button className="primary" type="button" onClick={() => setCreateOpen(true)}>
                <IconPlus />
                New work order
              </button>
            ) : null}
            <button className="ghost" type="button" onClick={signOut}>
              Sign out
            </button>
          </div>
        </header>

        <div className="metrics">
          {[
            { key: "OPEN", label: "Open", value: metrics.open, tone: "open" },
            { key: "ASSIGNED", label: "Assigned", value: metrics.assigned, tone: "assigned" },
            { key: "IN_PROGRESS", label: "In progress", value: metrics.active, tone: "active" },
            { key: "COMPLETE", label: "Complete", value: metrics.complete, tone: "complete" },
          ].map((metric) => (
            <button
              key={metric.key}
              className={`metric ${metric.tone} ${statusFilter === metric.key ? "active" : ""}`}
              type="button"
              onClick={() => setStatusFilter(statusFilter === metric.key ? "all" : metric.key)}
            >
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
            </button>
          ))}
          <button
            className={`metric attention ${attentionOnly ? "active" : ""}`}
            type="button"
            onClick={() => setAttentionOnly((current) => !current)}
          >
            <span>Needs eyes</span>
            <strong>{metrics.urgent}</strong>
          </button>
        </div>

        <div className="filters">
          <select value={tradeFilter} onChange={(event) => setTradeFilter(event.target.value)}>
            <option value="all">All trades</option>
            <option value="water">Water</option>
            <option value="electric">Electric</option>
          </select>
          <select value={districtFilter} onChange={(event) => setDistrictFilter(event.target.value)}>
            <option value="all">All districts</option>
            {districts.map((district) => (
              <option key={district.id} value={district.name}>
                {district.name}
              </option>
            ))}
          </select>
          <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
            <option value="all">All priorities</option>
            <option value="emergency">Emergency</option>
            <option value="urgent">Urgent</option>
            <option value="routine">Routine</option>
          </select>
          {(query ||
            tradeFilter !== "all" ||
            districtFilter !== "all" ||
            priorityFilter !== "all" ||
            attentionOnly ||
            statusFilter !== "all" ||
            crewFilter !== "all") && (
            <button
              className="text-btn"
              type="button"
              onClick={() => {
                setQuery("");
                setTradeFilter("all");
                setDistrictFilter("all");
                setPriorityFilter("all");
                setAttentionOnly(false);
                setStatusFilter("all");
                setCrewFilter("all");
              }}
            >
              Clear filters
            </button>
          )}
          <span className="filter-count">
            {filteredOrders.length} of {orders.length} jobs
          </span>
        </div>

        {error ? (
          <div className="banner error-banner">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        ) : null}
        {notice ? <div className="toast">{notice}</div> : null}

        {loading ? <div className="loading-bar" /> : null}

        <div className="board">
          {COLUMNS.filter((column) => statusFilter === "all" || statusFilter === column.key).map(
            (column) => {
              const columnOrders = filteredOrders.filter((order) => order.status === column.key);
              return (
                <section className={`column ${column.key.toLowerCase()}`} key={column.key}>
                  <header>
                    <div>
                      <h2>{column.label}</h2>
                      <p>{column.hint}</p>
                    </div>
                    <span>{columnOrders.length}</span>
                  </header>
                  <div className="column-body">
                    {columnOrders.length === 0 ? (
                      <div className="empty-column">No jobs in this lane</div>
                    ) : (
                      columnOrders.map((order) => {
                        const crewOptions = matchingCrews(order);
                        return (
                          <article
                            className={`request-card ${order.trade} ${order.priority} ${
                              selectedId === order.id ? "selected" : ""
                            }`}
                            key={order.id}
                            onClick={() => setSelectedId(order.id)}
                          >
                            <div className="card-top">
                              <span className="wo">{order.number}</span>
                              <span className={`pill ${order.priority}`}>{titleCase(order.priority)}</span>
                            </div>
                            <h3>{order.summary}</h3>
                            <p className="card-meta">
                              <IconPin />
                              {order.address}
                              <span>{order.district.name}</span>
                            </p>
                            <div className="card-foot">
                              <span className={`trade-chip ${order.trade}`}>
                                <TradeIcon trade={order.trade} />
                                {titleCase(order.trade)}
                              </span>
                              <span className="muted">{relativeTime(order.createdAt)}</span>
                            </div>
                            {order.assignment ? (
                              <p className="crew-line">{order.assignment.crew.name}</p>
                            ) : null}
                            {order.status === "OPEN" && canAssign ? (
                              <div
                                className="card-actions"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <select
                                  value={selectedCrews[order.id] || crewOptions[0]?.id || ""}
                                  onChange={(event) =>
                                    setSelectedCrews((current) => ({
                                      ...current,
                                      [order.id]: event.target.value,
                                    }))
                                  }
                                >
                                  {crewOptions.length === 0 ? (
                                    <option value="">No matching crew</option>
                                  ) : (
                                    crewOptions.map((crew) => (
                                      <option key={crew.id} value={crew.id}>
                                        {crew.name}
                                      </option>
                                    ))
                                  )}
                                </select>
                                <button
                                  className="primary"
                                  type="button"
                                  onClick={() => assign(order)}
                                  disabled={crewOptions.length === 0}
                                >
                                  Assign
                                </button>
                              </div>
                            ) : null}
                            {order.status === "ASSIGNED" && canAdvance ? (
                              <div
                                className="card-actions single"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <button
                                  className="primary"
                                  type="button"
                                  onClick={() => advance(order, "IN_PROGRESS")}
                                >
                                  Start job
                                </button>
                              </div>
                            ) : null}
                            {order.status === "IN_PROGRESS" && canAdvance ? (
                              <div
                                className="card-actions single"
                                onClick={(event) => event.stopPropagation()}
                              >
                                <button
                                  className="primary"
                                  type="button"
                                  onClick={() => advance(order, "COMPLETE")}
                                >
                                  Close out
                                </button>
                              </div>
                            ) : null}
                          </article>
                        );
                      })
                    )}
                  </div>
                </section>
              );
            },
          )}
        </div>
      </section>

      {selectedOrder ? (
        <div className="drawer-scrim" onClick={() => setSelectedId(null)}>
          <aside className="drawer" onClick={(event) => event.stopPropagation()}>
            <header>
              <div>
                <p className="wo">{selectedOrder.number}</p>
                <h2>{selectedOrder.summary}</h2>
              </div>
              <button className="icon-btn" type="button" onClick={() => setSelectedId(null)}>
                <IconClose />
              </button>
            </header>
            <div className="drawer-pills">
              <span className={`pill ${selectedOrder.priority}`}>{titleCase(selectedOrder.priority)}</span>
              <span className={`trade-chip ${selectedOrder.trade}`}>
                <TradeIcon trade={selectedOrder.trade} />
                {titleCase(selectedOrder.trade)}
              </span>
              <span className={`pill ${selectedOrder.status.toLowerCase()}`}>
                {titleCase(selectedOrder.status)}
              </span>
            </div>
            <dl className="detail-grid">
              <div>
                <dt>Address</dt>
                <dd>{selectedOrder.address}</dd>
              </div>
              <div>
                <dt>District</dt>
                <dd>{selectedOrder.district.name}</dd>
              </div>
              <div>
                <dt>Opened</dt>
                <dd>{clockTime(selectedOrder.createdAt) || "Today"}</dd>
              </div>
              <div>
                <dt>Crew</dt>
                <dd>{selectedOrder.assignment?.crew.name || "Unassigned"}</dd>
              </div>
            </dl>

            {selectedOrder.status === "OPEN" && canAssign ? (
              <div className="drawer-actions">
                <label>
                  Assign crew
                  <select
                    value={selectedCrews[selectedOrder.id] || matchingCrews(selectedOrder)[0]?.id || ""}
                    onChange={(event) =>
                      setSelectedCrews((current) => ({
                        ...current,
                        [selectedOrder.id]: event.target.value,
                      }))
                    }
                  >
                    {matchingCrews(selectedOrder).map((crew) => (
                      <option key={crew.id} value={crew.id}>
                        {crew.name} · {crew.status}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="primary wide" type="button" onClick={() => assign(selectedOrder)}>
                  Assign crew
                </button>
              </div>
            ) : null}

            {(selectedOrder.status === "ASSIGNED" || selectedOrder.status === "IN_PROGRESS") &&
            canAdvance ? (
              <div className="drawer-actions">
                <label>
                  Field note
                  <textarea
                    value={notes[selectedOrder.id] || ""}
                    placeholder={
                      selectedOrder.status === "IN_PROGRESS"
                        ? "Closeout note"
                        : "What did the crew find?"
                    }
                    onChange={(event) =>
                      setNotes((current) => ({
                        ...current,
                        [selectedOrder.id]: event.target.value,
                      }))
                    }
                  />
                </label>
                <button
                  className="primary wide"
                  type="button"
                  onClick={() =>
                    advance(
                      selectedOrder,
                      selectedOrder.status === "ASSIGNED" ? "IN_PROGRESS" : "COMPLETE",
                    )
                  }
                >
                  {selectedOrder.status === "ASSIGNED" ? "Mark in progress" : "Complete job"}
                </button>
              </div>
            ) : null}

            <section className="timeline">
              <h3>Job history</h3>
              <ol>
                <li>
                  <strong>Opened</strong>
                  <span>{clockTime(selectedOrder.createdAt) || "Seeded job"}</span>
                </li>
                {selectedOrder.assignment ? (
                  <li>
                    <strong>Assigned to {selectedOrder.assignment.crew.name}</strong>
                    <span>
                      {selectedOrder.assignment.dispatcherName}
                      {selectedOrder.assignment.assignedAt
                        ? ` · ${clockTime(selectedOrder.assignment.assignedAt)}`
                        : ""}
                    </span>
                  </li>
                ) : null}
                {selectedOrder.statusEvents.map((event) => (
                  <li key={event.id}>
                    <strong>
                      {titleCase(event.status)} · {event.actorName}
                    </strong>
                    <span>
                      {event.note || "No note"}
                      {event.createdAt ? ` · ${clockTime(event.createdAt)}` : ""}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </aside>
        </div>
      ) : null}

      {createOpen ? (
        <div className="drawer-scrim" onClick={() => setCreateOpen(false)}>
          <form
            className="drawer create-drawer"
            onClick={(event) => event.stopPropagation()}
            onSubmit={createOrder}
          >
            <header>
              <div>
                <p className="eyebrow">New ticket</p>
                <h2>Open a work order</h2>
              </div>
              <button className="icon-btn" type="button" onClick={() => setCreateOpen(false)}>
                <IconClose />
              </button>
            </header>
            <div className="choice-row">
              {["water", "electric"].map((trade) => (
                <button
                  key={trade}
                  className={`choice ${trade} ${draftTrade === trade ? "active" : ""}`}
                  type="button"
                  onClick={() => setDraftTrade(trade)}
                >
                  <TradeIcon trade={trade} />
                  {titleCase(trade)}
                </button>
              ))}
            </div>
            <div className="choice-row">
              {["routine", "urgent", "emergency"].map((priority) => (
                <button
                  key={priority}
                  className={`choice ${priority} ${draftPriority === priority ? "active" : ""}`}
                  type="button"
                  onClick={() => setDraftPriority(priority)}
                >
                  {titleCase(priority)}
                </button>
              ))}
            </div>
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
              Summary
              <input name="summary" placeholder="Water main leak at the curb stop" required />
            </label>
            <button className="primary wide" type="submit">
              Create work order
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
