import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { changePost, createPost } from "@/actions/work";
import { ActionButton, ActionForm, Field, FileField, SelectField } from "@/components/form";
import { Empty, Expand, FileLink, Page, Row, Rows, Tag } from "@/components/ui";
import { getDb, schema as t } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/site";

export const metadata: Metadata = { title: "Posts" };

export default async function Posts() {
  await requireUser("posts.write");
  const rows = await (await getDb()).select({ p: t.posts, author: t.users.name }).from(t.posts).leftJoin(t.users, eq(t.users.id, t.posts.authorId)).orderBy(desc(t.posts.createdAt)).limit(200);
  return (
    <Page photo="chemistry" title="Posts" intro="News and publications. Published posts appear on the public News page.">
      <Expand label="Write a post"><ActionForm action={createPost} submit="Save post"><SelectField label="Kind" name="kind" options={[{ value: "news", label: "News" }, { value: "publication", label: "Publication" }]} /><Field label="Title" name="title" maxLength={160} required /><Field label="Text" name="body" as="textarea" rows={8} maxLength={10000} required /><FileField hint="Optional, up to 4 MB. Anyone can download it once the post is published." /><label className="flex min-h-9 items-center gap-2"><input type="checkbox" name="publish" className="size-5 accent-[var(--action)]" />Publish now</label></ActionForm></Expand>
      {rows.length ? <Rows>{rows.map(({ p, author }) => (
        <Row key={p.id}><div className="flex flex-wrap justify-between gap-3"><div className="min-w-0 flex-1 basis-64"><h2 className="text-lg">{p.title}</h2><p className="text-[15px] text-soft">{p.kind === "news" ? "News" : "Publication"} by {author ?? "a former member"}, {fmtDate(p.createdAt)}</p><p className="mt-1 max-w-[70ch] whitespace-pre-line">{p.body}</p><FileLink id={p.fileId} /></div>
          <div className="flex flex-wrap items-start gap-2">{p.published ? <Tag tone="good">Published</Tag> : <Tag>Draft</Tag>}<ActionButton action={changePost} values={{ postId: p.id, change: p.published ? "unpublish" : "publish" }} label={p.published ? "Unpublish" : "Publish"} /><ActionButton action={changePost} values={{ postId: p.id, change: "delete" }} label="Delete" className="btn-danger" confirm="Delete this post?" /></div></div></Row>
      ))}</Rows> : <Empty>No posts yet.</Empty>}
    </Page>
  );
}
