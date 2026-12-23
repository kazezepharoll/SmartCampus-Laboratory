export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { sessionSecret } = await import("./lib/secret");
  sessionSecret(); // fail at startup, not at the first sign-in
  const { getDb } = await import("./db");
  const { seedIfEmpty } = await import("./db/seed");
  const { startMonitor } = await import("./lib/monitor");
  await seedIfEmpty(await getDb());
  startMonitor();
}
