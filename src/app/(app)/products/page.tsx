import type { Metadata } from "next";
import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { createProduct, setProductStatus } from "@/actions/work";
import { ActionButton, ActionForm, Field, FileField, SelectField } from "@/components/form";
import { Empty, Expand, FileLink, Page, Row, Rows, StatusTag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { can } from "@/lib/roles";

export const metadata: Metadata = { title: "Products" };

export default async function Products() {
  const user = await requireUser();
  const db = await getDb();
  const write = can(user.role, "products.write");
  const [rows, projects] = await Promise.all([
    db.select({ x: t.products, project: t.projects.title, owner: t.users.name }).from(t.products).leftJoin(t.projects, eq(t.projects.id, t.products.projectId)).leftJoin(t.users, eq(t.users.id, t.products.ownerId)).orderBy(desc(t.products.createdAt)),
    write ? db.select().from(t.projects).orderBy(asc(t.projects.title)) : [],
  ]);
  return (
    <Page photo="pipette" title="Products" intro="What the lab's projects have produced.">
      {write && <Expand label="Add a product"><ActionForm action={createProduct} submit="Add product"><Field label="Name" name="name" maxLength={100} required /><Field label="Description" name="description" as="textarea" maxLength={2000} required /><SelectField label="Project" name="projectId" empty="No project" options={projects.map((p) => ({ value: p.id, label: p.title }))} /><FileField /></ActionForm></Expand>}
      {rows.length ? <Rows>{rows.map(({ x, project, owner }) => (
        <Row key={x.id}><div className="flex flex-wrap justify-between gap-3">
          <div className="min-w-0 flex-1 basis-64"><h2 className="text-lg">{x.name}</h2><p className="max-w-[70ch] whitespace-pre-line">{x.description}</p><p className="mt-1 text-[15px] text-soft">{owner ? `Added by ${owner}` : "Owner unknown"}{project && <>, from <Link href={`/projects/${x.projectId}`} className="link">{project}</Link></>}</p><FileLink id={x.fileId} /></div>
          <div className="flex flex-wrap items-start gap-2"><StatusTag status={x.status} />
            {write && (user.role === "director" || x.ownerId === user.id) && <>
              {x.status !== "available" && <ActionButton action={setProductStatus} values={{ productId: x.id, status: "available" }} label="Make available" />}
              {x.status === "available" && <ActionButton action={setProductStatus} values={{ productId: x.id, status: "retired" }} label="Retire" />}
              <ActionButton action={setProductStatus} values={{ productId: x.id, status: "delete" }} label="Delete" className="btn-danger" confirm="Delete this product?" />
            </>}
          </div></div></Row>
      ))}</Rows> : <Empty>No products yet.</Empty>}
    </Page>
  );
}
