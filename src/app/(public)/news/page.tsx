import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { getDb, schema as t } from "@/db";
import { Empty, FileLink, Page } from "@/components/ui";
import { fmtDate } from "@/lib/site";

export const metadata: Metadata = { title: "News and publications" };
export const dynamic = "force-dynamic";

export default async function News() {
  const posts = await (await getDb()).select().from(t.posts).where(eq(t.posts.published, true)).orderBy(desc(t.posts.createdAt)).limit(100);
  return (
    <Page photo="scientists" title="News and publications">
      {posts.length === 0 && <Empty>Nothing published yet.</Empty>}
      {posts.map((post) => (
        <article key={post.id} className="panel grid gap-2 p-6 sm:p-8">
          <h2 className="text-2xl">{post.title}</h2>
          <p className="text-sm text-soft">{post.kind === "news" ? "News" : "Publication"}, {fmtDate(post.createdAt)}</p>
          <p className="max-w-[70ch] whitespace-pre-line">{post.body}</p>
          <FileLink id={post.fileId} />
        </article>
      ))}
    </Page>
  );
}
