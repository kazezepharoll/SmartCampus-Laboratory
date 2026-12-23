"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <div className="panel m-8 p-9"><h1 className="text-2xl">This page didn&rsquo;t load</h1><p className="mt-2 text-soft">The server had a problem. Nothing you saved was lost.</p><button className="btn mt-5" onClick={reset}>Try again</button></div>;
}
