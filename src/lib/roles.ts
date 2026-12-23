export const ROLES = ["administrator", "director", "vice_rector", "team_manager", "resource_manager", "researcher", "ministerial_agent"] as const;
export type Role = (typeof ROLES)[number];

export const roleLabel: Record<Role, string> = {
  administrator: "Administrator",
  director: "Director",
  vice_rector: "Vice Rector",
  team_manager: "Team Manager",
  resource_manager: "Resource Manager",
  researcher: "Researcher",
  ministerial_agent: "Ministerial Agent",
};

const grants = {
  "lab.view": ["administrator", "director", "vice_rector", "team_manager", "resource_manager", "ministerial_agent", "researcher"],
  "devices.control": ["administrator", "resource_manager"],
  "devices.manage": ["administrator", "resource_manager"],
  "rooms.manage": ["administrator", "resource_manager"],
  "rooms.request": ["administrator", "resource_manager", "team_manager"],
  "rooms.decide": ["director"],
  "bookings.create": ["administrator", "director", "vice_rector", "team_manager", "resource_manager", "researcher"],
  "bookings.approve": ["administrator", "resource_manager"],
  "projects.manage": ["director", "team_manager"],
  "proposals.view": ["director", "vice_rector", "team_manager", "researcher"],
  "proposals.submit": ["researcher", "team_manager"],
  "proposals.endorse": ["team_manager"],
  "proposals.approve": ["director"],
  "products.write": ["director", "team_manager", "researcher"],
  "posts.write": ["director", "vice_rector"],
  "reports.write": ["administrator", "director", "vice_rector", "team_manager", "resource_manager", "researcher"],
  "reports.all": ["administrator", "director", "vice_rector", "ministerial_agent"],
  "constraints.write": ["ministerial_agent"],
  "people.manage": ["administrator", "director", "team_manager"],
  "access.manage": ["administrator"],
  "audit.view": ["administrator"],
  "messages.view": ["administrator", "director"],
} as const satisfies Record<string, readonly Role[]>;

export type Capability = keyof typeof grants;
export const can = (role: Role, cap: Capability) => (grants[cap] as readonly Role[]).includes(role);
export const rolesWith = (cap: Capability) => [...grants[cap]] as Role[];

/** Roles each manager may create, edit or deactivate. Nobody can edit an account above this list. */
export function assignableRoles(role: Role): Role[] {
  if (role === "administrator") return [...ROLES];
  if (role === "director") return ["team_manager", "resource_manager", "researcher"];
  if (role === "team_manager") return ["researcher"];
  return [];
}

export type Actor = { id: number; role: Role; teamId: number | null };

export function canEditPerson(actor: Actor, target: Actor) {
  if (actor.id === target.id || !assignableRoles(actor.role).includes(target.role)) return false;
  return actor.role !== "team_manager" || (actor.teamId !== null && actor.teamId === target.teamId);
}

/** Directors run every project; team managers only their own team's. */
export const canEditProject = (actor: Actor, project: { teamId: number | null; leadId: number | null }) =>
  actor.role === "director" || project.leadId === actor.id || (actor.role === "team_manager" && actor.teamId !== null && actor.teamId === project.teamId);
