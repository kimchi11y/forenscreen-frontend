// Same-origin proxy to Neon Auth, so its session cookie is first-party.
// A plain vercel.json rewrite is not enough: Neon rejects the forwarded Host
// header (INVALID_HOSTNAME), so the request is re-sent with Host left to fetch.
const UPSTREAM =
  "https://ep-sparkling-lab-aogtcit9.neonauth.c-2.ap-southeast-1.aws.neon.tech/neondb/auth";

async function handler(request) {
  // vercel.json rewrites /api/auth/<path> to /api/auth?path=<path>: a nested
  // catch-all file did not match multi-segment paths such as sign-in/email.
  const url = new URL(request.url);
  const path = url.searchParams.get("path") ?? "";
  url.searchParams.delete("path");
  const query = url.searchParams.toString();
  const target = `${UPSTREAM}/${path}${query ? `?${query}` : ""}`;

  const headers = new Headers(request.headers);
  for (const name of [...headers.keys()]) {
    if (name === "host" || name.startsWith("x-forwarded-") || name.startsWith("x-vercel-")) {
      headers.delete(name);
    }
  }

  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: hasBody ? request.body : undefined,
    duplex: "half",
    redirect: "manual",
  });

  // fetch already decoded the body, so these no longer describe it.
  const out = new Headers(upstream.headers);
  out.delete("content-encoding");
  out.delete("content-length");
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
