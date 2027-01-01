CREATE TABLE users (
  id UUID PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL,
  password_hash TEXT NOT NULL
);

CREATE TABLE districts (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE crews (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  trade TEXT NOT NULL,
  district_id UUID NOT NULL REFERENCES districts(id),
  status TEXT NOT NULL
);

CREATE TABLE work_orders (
  id UUID PRIMARY KEY,
  number TEXT NOT NULL UNIQUE,
  trade TEXT NOT NULL,
  priority TEXT NOT NULL,
  address TEXT NOT NULL,
  district_id UUID NOT NULL REFERENCES districts(id),
  summary TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE assignments (
  id UUID PRIMARY KEY,
  work_order_id UUID NOT NULL UNIQUE REFERENCES work_orders(id),
  crew_id UUID NOT NULL REFERENCES crews(id),
  dispatcher_name TEXT NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE status_events (
  id UUID PRIMARY KEY,
  work_order_id UUID NOT NULL REFERENCES work_orders(id),
  status TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_events (
  id UUID PRIMARY KEY,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO users (id, username, display_name, role, password_hash) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', 'dispatch', 'Dana Ruiz', 'DISPATCHER', '$2a$10$LjGdT.zk0crf3Zsnws8Df.8VH8Ed5B1Z94kA6QwQXxCoy.K4NFffK'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', 'crew', 'Ellis Grant', 'CREW_LEAD', '$2a$10$LjGdT.zk0crf3Zsnws8Df.8VH8Ed5B1Z94kA6QwQXxCoy.K4NFffK'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 'supervisor', 'Priya Shah', 'SUPERVISOR', '$2a$10$LjGdT.zk0crf3Zsnws8Df.8VH8Ed5B1Z94kA6QwQXxCoy.K4NFffK');

INSERT INTO districts (id, name) VALUES
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'North'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'East'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 'River');

INSERT INTO crews (id, name, trade, district_id, status) VALUES
  ('cccccccc-cccc-cccc-cccc-ccccccccccc1', 'North Water', 'water', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'available'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc2', 'East Electric', 'electric', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'available'),
  ('cccccccc-cccc-cccc-cccc-ccccccccccc3', 'River Water', 'water', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 'available');

INSERT INTO work_orders (id, number, trade, priority, address, district_id, summary, status) VALUES
  ('dddddddd-dddd-dddd-dddd-ddddddddddd1', 'WO-1042', 'water', 'urgent', '418 Cedar Ave', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Water main leak at the curb stop', 'OPEN');
