export const COLUMNS = [
  { key: "OPEN", label: "Open", hint: "Waiting on a crew" },
  { key: "ASSIGNED", label: "Assigned", hint: "Crew notified" },
  { key: "IN_PROGRESS", label: "In progress", hint: "Work underway" },
  { key: "COMPLETE", label: "Complete", hint: "Service restored" },
] as const;

export const PRIORITY_RANK: Record<string, number> = {
  emergency: 0,
  urgent: 1,
  routine: 2,
};

export function titleCase(value: string) {
  return value
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function roleLabel(role: string) {
  if (role === "CREW_LEAD") return "Crew lead";
  if (role === "DISPATCHER") return "Dispatcher";
  if (role === "SUPERVISOR") return "Supervisor";
  return titleCase(role);
}

export function relativeTime(value?: string) {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const delta = Date.now() - then;
  const minutes = Math.round(delta / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function clockTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
