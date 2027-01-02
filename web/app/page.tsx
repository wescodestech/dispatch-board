"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { PRIORITY_RANK, clockTime, relativeTime, roleLabel, titleCase } from "../lib/format";
import type { Crew, District, Session, WorkOrder } from "../lib/types";

const DEMO_ACCOUNTS = [
  { username: "dispatch", role: "Dispatcher", name: "Dana Ruiz" },
  { username: "crew", role: "Crew lead", name: "Ellis Grant" },
  { username: "supervisor", role: "Supervisor", name: "Priya Shah" },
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

const DISTRICT_ANCHORS: Record<string, { x: number; y: number }> = {
  North: { x: 22, y: 26 },
  East: { x: 70, y: 28 },
  River: { x: 24, y: 70 },
};

function pinPosition(order: WorkOrder, index: number) {
  const anchor = DISTRICT_ANCHORS[order.district.name] ?? { x: 48, y: 48 };
  return {
    x: Math.min(88, anchor.x + (index % 3) * 8),
    y: Math.min(86, anchor.y + Math.floor(index / 3) * 10),
  };
}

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
    setSelectedId((current) => current || nextOrders[0]?.id || null);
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

  const filteredOrders = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders
      .filter((order) => {
        if (tradeFilter !== "all" && order.trade !== tradeFilter) return false;
        if (districtFilter !== "all" && order.district.name !== districtFilter) return false;
        if (priorityFilter !== "all" && order.priority !== priorityFilter) return false;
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
  }, [orders, crews, query, tradeFilter, districtFilter, priorityFilter, statusFilter, crewFilter]);

  const selectedOrder = orders.find((order) => order.id === selectedId) ?? filteredOrders[0] ?? null;
  const canCreate = session ? session.user.role !== "CREW_LEAD" : false;
  const canAssign = session ? session.user.role !== "CREW_LEAD" : false;
  const canAdvance = session ? session.user.role !== "DISPATCHER" : false;
  const liveCount = orders.filter((order) => order.status !== "COMPLETE").length;

  const ticker = useMemo(() => {
    const latest = [...orders]
      .sort((left, right) => (right.createdAt || "").localeCompare(left.createdAt || ""))
      .slice(0, 4)
      .map((order) => `${order.number} ${order.district.name.toUpperCase()} ${order.trade.toUpperCase()} · ${order.summary}`);
    return latest.join("  ·  ") || "No live traffic on the radio";
  }, [orders]);

  function matchingCrews(order: WorkOrder) {
    return crews.filter((crew) => crew.trade === order.trade && crew.district.id === order.district.id);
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
      const created = await api<WorkOrder>(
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
      setSelectedId(created.id);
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
    setStatusFilter("all");
    setCrewFilter("all");
  }

  if (!session) {
    return (
      <div className="login">
        <section className="login-map">
          <div className="login-photos" aria-hidden="true">
            {LOGIN_SLIDES.map((src, index) => (
              <img key={src} src={src} alt="" className={index === slide ? "active" : ""} />
            ))}
          </div>
          <div className="login-shade" aria-hidden="true" />
          <div className="kicker">City of Redcedar Utilities</div>
          <div>
            <h1>
              CAD
              <br />
              desk
            </h1>
            <p>Water and electric jobs, district by district. Check in, take the radio, work the map.</p>
          </div>
          <div className="kicker">North · East · River</div>
        </section>
        <form className="checkin" onSubmit={login}>
          <h2>Radio check-in</h2>
          <p>Seeded accounts. Password redcedar.</p>
          <div className="role-keys">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.username}
                type="button"
                className={username === account.username ? "active" : ""}
                onClick={() => setUsername(account.username)}
              >
                {account.name} · {account.role}
              </button>
            ))}
          </div>
          <label>
            Badge
            <input value={username} onChange={(event) => setUsername(event.target.value)} />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </label>
          <button className="go" type="submit">
            Take the desk
          </button>
          {error ? <p className="error">{error}</p> : null}
        </form>
      </div>
    );
  }

  const districtPins = new Map<string, number>();

  return (
    <div className="app">
      <header className="radio">
        <strong>Redcedar CAD</strong>
        <div className="meta">
          {roleLabel(session.user.role).toUpperCase()} · {now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })} ·{" "}
          {liveCount} LIVE JOBS
        </div>
        <div className="radio-tools">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search jobs, streets, crews"
            aria-label="Search jobs, streets, crews"
          />
          {canCreate ? (
            <button className="ghost" type="button" onClick={() => setCreateOpen(true)}>
              New job
            </button>
          ) : null}
          <button type="button" onClick={signOut}>
            Check out
          </button>
        </div>
      </header>
      <div className="ticker">{notice || ticker}</div>
      {error ? <div className="banner">{error}</div> : null}
      {loading ? <div className="ticker">Loading the desk…</div> : null}

      <div className="console">
        <nav className="districts">
          <button
            className={districtFilter === "all" ? "active" : ""}
            type="button"
            onClick={() => setDistrictFilter("all")}
          >
            All
          </button>
          {districts.map((district) => (
            <button
              key={district.id}
              className={districtFilter === district.name ? "active" : ""}
              type="button"
              onClick={() => setDistrictFilter(district.name)}
            >
              {district.name}
            </button>
          ))}
        </nav>

        <div className="map-wrap">
          <svg viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <rect width="800" height="520" fill="#d5cfc2" />
            <path d="M0 0 H800 V210 H0 Z" fill="#cfc6b4" />
            <path d="M0 210 H430 V520 H0 Z" fill="#c8d0c4" />
            <path d="M430 210 H800 V520 H430 Z" fill="#d3cbb8" />
            <path
              d="M390 0 C420 80, 360 160, 410 240 C470 330, 430 420, 470 520"
              fill="none"
              stroke="#7aa0b0"
              strokeWidth="28"
            />
            <g stroke="#b3aa9a" strokeWidth="8" fill="none">
              <path d="M40 80 H760" />
              <path d="M40 160 H760" />
              <path d="M40 250 H760" />
              <path d="M40 340 H760" />
              <path d="M40 430 H760" />
              <path d="M120 30 V490" />
              <path d="M250 30 V490" />
              <path d="M380 30 V490" />
              <path d="M520 30 V490" />
              <path d="M660 30 V490" />
            </g>
            <text x="70" y="50" fill="#6b6256" fontFamily="Barlow Condensed" fontSize="22" letterSpacing="3">
              NORTH
            </text>
            <text x="560" y="50" fill="#6b6256" fontFamily="Barlow Condensed" fontSize="22" letterSpacing="3">
              EAST
            </text>
            <text x="70" y="500" fill="#6b6256" fontFamily="Barlow Condensed" fontSize="22" letterSpacing="3">
              RIVER
            </text>
          </svg>
          {filteredOrders.map((order) => {
            const seen = districtPins.get(order.district.name) ?? 0;
            districtPins.set(order.district.name, seen + 1);
            const point = pinPosition(order, seen);
            return (
              <button
                key={order.id}
                className={`pin ${order.priority} ${order.status.toLowerCase()} ${
                  selectedOrder?.id === order.id ? "selected" : ""
                }`}
                style={{ left: `${point.x}%`, top: `${point.y}%` }}
                type="button"
                onClick={() => {
                  setSelectedId(order.id);
                  setCreateOpen(false);
                }}
              >
                <div className="flag">
                  {order.number}
                  <br />
                  {order.trade}
                </div>
                <div className="stem" />
              </button>
            );
          })}
        </div>

        <aside className="ticket">
          {createOpen ? (
            <form onSubmit={createOrder}>
              <div className="wo">New ticket</div>
              <h2>Open a work order</h2>
              <label>
                Trade
                <select value={draftTrade} onChange={(event) => setDraftTrade(event.target.value)}>
                  <option value="water">Water</option>
                  <option value="electric">Electric</option>
                </select>
              </label>
              <label>
                Priority
                <select value={draftPriority} onChange={(event) => setDraftPriority(event.target.value)}>
                  <option value="routine">Routine</option>
                  <option value="urgent">Urgent</option>
                  <option value="emergency">Emergency</option>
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
                Summary
                <input name="summary" placeholder="Water main leak at the curb stop" required />
              </label>
              <button className="assign" type="submit">
                Create work order
              </button>
              <button className="new-job" type="button" onClick={() => setCreateOpen(false)}>
                Cancel
              </button>
            </form>
          ) : selectedOrder ? (
            <>
              <div className="wo">
                {selectedOrder.number} · {titleCase(selectedOrder.status)}
              </div>
              <h2>{selectedOrder.summary}</h2>
              <div className="sla">
                <span>Opened</span>
                <strong>{relativeTime(selectedOrder.createdAt) || "Seeded job"}</strong>
              </div>
              <div className="facts">
                <div>
                  <span>Address</span>
                  <b>{selectedOrder.address}</b>
                </div>
                <div>
                  <span>District</span>
                  <b>{selectedOrder.district.name}</b>
                </div>
                <div>
                  <span>Trade</span>
                  <b>{titleCase(selectedOrder.trade)}</b>
                </div>
                <div>
                  <span>Priority</span>
                  <b>{titleCase(selectedOrder.priority)}</b>
                </div>
                <div>
                  <span>Crew</span>
                  <b>{selectedOrder.assignment?.crew.name || "Unassigned"}</b>
                </div>
              </div>
              <div className="filters">
                <select value={tradeFilter} onChange={(event) => setTradeFilter(event.target.value)}>
                  <option value="all">All trades</option>
                  <option value="water">Water</option>
                  <option value="electric">Electric</option>
                </select>
                <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
                  <option value="all">All priorities</option>
                  <option value="emergency">Emergency</option>
                  <option value="urgent">Urgent</option>
                  <option value="routine">Routine</option>
                </select>
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                  <option value="all">All statuses</option>
                  <option value="OPEN">Open</option>
                  <option value="ASSIGNED">Assigned</option>
                  <option value="IN_PROGRESS">In progress</option>
                  <option value="COMPLETE">Complete</option>
                </select>
              </div>
              {selectedOrder.status === "OPEN" && canAssign ? (
                <>
                  <label>
                    Assign matching crew
                    <select
                      value={selectedCrews[selectedOrder.id] || matchingCrews(selectedOrder)[0]?.id || ""}
                      onChange={(event) =>
                        setSelectedCrews((current) => ({
                          ...current,
                          [selectedOrder.id]: event.target.value,
                        }))
                      }
                    >
                      {matchingCrews(selectedOrder).length === 0 ? (
                        <option value="">No matching crew</option>
                      ) : (
                        matchingCrews(selectedOrder).map((crew) => (
                          <option key={crew.id} value={crew.id}>
                            {crew.name}
                          </option>
                        ))
                      )}
                    </select>
                  </label>
                  <button
                    className="assign"
                    type="button"
                    onClick={() => assign(selectedOrder)}
                    disabled={matchingCrews(selectedOrder).length === 0}
                  >
                    Dispatch crew
                  </button>
                </>
              ) : null}
              {(selectedOrder.status === "ASSIGNED" || selectedOrder.status === "IN_PROGRESS") && canAdvance ? (
                <>
                  <label>
                    Field note
                    <textarea
                      value={notes[selectedOrder.id] || ""}
                      placeholder={selectedOrder.status === "IN_PROGRESS" ? "Closeout note" : "What did the crew find?"}
                      onChange={(event) =>
                        setNotes((current) => ({
                          ...current,
                          [selectedOrder.id]: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <button
                    className="assign"
                    type="button"
                    onClick={() =>
                      advance(selectedOrder, selectedOrder.status === "ASSIGNED" ? "IN_PROGRESS" : "COMPLETE")
                    }
                  >
                    {selectedOrder.status === "ASSIGNED" ? "Mark in progress" : "Complete job"}
                  </button>
                </>
              ) : null}
              {canCreate ? (
                <button className="new-job" type="button" onClick={() => setCreateOpen(true)}>
                  Open new work order
                </button>
              ) : null}
              <div className="hist">
                <p>Opened {clockTime(selectedOrder.createdAt) || "with the seed"} · Dana Ruiz desk</p>
                {selectedOrder.assignment ? (
                  <p>
                    Assigned to {selectedOrder.assignment.crew.name}
                    {selectedOrder.assignment.assignedAt ? ` · ${clockTime(selectedOrder.assignment.assignedAt)}` : ""}
                  </p>
                ) : (
                  <p>Waiting on assignment</p>
                )}
                <ul>
                  {selectedOrder.statusEvents.map((event) => (
                    <li key={event.id}>
                      {titleCase(event.status)} · {event.actorName}
                      {event.note ? ` · ${event.note}` : ""}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <>
              <h2>No jobs on the map</h2>
              <p className="hist">Open a work order to put the first pin on the CAD desk.</p>
              {canCreate ? (
                <button className="new-job" type="button" onClick={() => setCreateOpen(true)}>
                  Open new work order
                </button>
              ) : null}
            </>
          )}
        </aside>
      </div>

      <div className="units">
        {crews.map((crew) => {
          const load = crewLoad(crew);
          return (
            <button
              className={`unit ${load ? "busy" : ""} ${crewFilter === crew.id ? "active" : ""}`}
              key={crew.id}
              type="button"
              onClick={() => setCrewFilter(crewFilter === crew.id ? "all" : crew.id)}
            >
              <strong>{crew.name}</strong>
              <span>
                {load ? `${load} live` : "Available"} · {titleCase(crew.trade)} · {crew.district.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
