import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { createPerson, createTeam, updatePerson } from "@/actions/people";
import { ActionForm, Field, SelectField } from "@/components/form";
import { Expand, Page, Row, Rows, Section, Tag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { assignableRoles, canEditPerson, roleLabel } from "@/lib/roles";

export const metadata: Metadata = { title: "People" };

export default async function People() {
  const user = await requireUser("people.manage");
  const manager = user.role === "team_manager";
  const db = await getDb();
  const [people, teams] = await Promise.all([
    db.select({ id: t.users.id, name: t.users.name, email: t.users.email, phone: t.users.phone, role: t.users.role, teamId: t.users.teamId, active: t.users.active }).from(t.users).where(manager ? eq(t.users.teamId, user.teamId ?? 0) : undefined).orderBy(asc(t.users.name)),
    db.select().from(t.teams).orderBy(asc(t.teams.name)),
  ]);
  const roles = assignableRoles(user.role).map((r) => ({ value: r, label: roleLabel[r] }));
  const teamOptions = teams.map((x) => ({ value: x.id, label: x.name }));
  return (
    <Page title="People" intro={manager ? "The researchers in your team." : "Accounts, roles and teams."}>
      <div className="flex flex-wrap items-start gap-4">
        <Expand label="Add a person"><ActionForm action={createPerson} submit="Create account"><div className="grid gap-5 sm:grid-cols-2"><Field label="Name" name="name" maxLength={80} required /><Field label="Email" name="email" type="email" required /><SelectField label="Role" name="role" options={roles} />{!manager && <SelectField label="Team" name="teamId" empty="No team" options={teamOptions} />}</div><Field label="First password" name="password" type="password" autoComplete="new-password" minLength={10} hint="At least 10 characters. They can change it from their profile." required /></ActionForm></Expand>
        {!manager && <Expand label="Add a team"><ActionForm action={createTeam} submit="Add team"><Field label="Name" name="name" maxLength={80} required /><Field label="What it works on" name="description" as="textarea" rows={2} maxLength={500} /></ActionForm></Expand>}
      </div>
      <Section title={`${people.length} ${people.length === 1 ? "person" : "people"}`}><Rows>{people.map((p) => (
        <Row key={p.id}><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="font-semibold">{p.name}{p.id === user.id && " (you)"}</p><p className="text-sm break-all text-soft">{p.email}{p.phone && `, ${p.phone}`}</p></div><div className="flex flex-wrap gap-2"><Tag>{roleLabel[p.role]}</Tag>{p.teamId && <Tag>{teams.find((x) => x.id === p.teamId)?.name}</Tag>}{!p.active && <Tag tone="bad">Deactivated</Tag>}</div></div>
          {canEditPerson(user, p) && <details className="mt-2"><summary className="link w-fit text-sm">Edit account</summary><ActionForm action={updatePerson} submit="Save changes" keep className="mt-3 max-w-2xl"><input type="hidden" name="userId" value={p.id} /><div className="grid gap-5 sm:grid-cols-2"><SelectField label="Role" name="role" defaultValue={p.role} options={roles} />{!manager && <SelectField label="Team" name="teamId" empty="No team" defaultValue={p.teamId ?? ""} options={teamOptions} />}<SelectField label="Account" name="active" defaultValue={String(p.active)} options={[{ value: "true", label: "Active" }, { value: "false", label: "Deactivated" }]} /><Field label="New password" name="password" type="password" autoComplete="new-password" hint="Leave empty to keep the current one." /></div></ActionForm></details>}
        </Row>
      ))}</Rows></Section>
    </Page>
  );
}
