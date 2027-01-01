export type District = { id: string; name: string };

export type Crew = {
  id: string;
  name: string;
  trade: string;
  status: string;
  district: District;
};

export type StatusEvent = {
  id: string;
  status: string;
  actorName: string;
  note: string;
  createdAt?: string;
};

export type WorkOrder = {
  id: string;
  number: string;
  trade: string;
  priority: string;
  address: string;
  summary: string;
  status: string;
  createdAt?: string;
  district: District;
  assignment?: {
    crew: Crew;
    dispatcherName: string;
    assignedAt?: string;
  } | null;
  statusEvents: StatusEvent[];
};

export type Session = {
  token: string;
  user: { username: string; role: string; displayName: string };
};
