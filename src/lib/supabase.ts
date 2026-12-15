import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

/** Waits between attempts, so a call is given up after about 3.5 s. */
const RETRY_DELAYS_MS = [500, 1000, 2000];

/**
 * fetch that retries when Supabase can't be reached: a network error, or a
 * 502-and-up from its gateway. While the database is starting up, the gateway
 * answers with an HTML error page (526 "Invalid SSL certificate" on
 * 15 Dec 2026). A 500 is the query's own failure and is not retried.
 *
 * Everything the site sends is a read, so repeating a call is safe.
 */
export async function fetchWithRetry(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const delay = RETRY_DELAYS_MS[attempt];
    try {
      const res = await fetch(input, init);
      if (res.status < 502 || delay === undefined) return res;
      await res.body?.cancel();
    } catch (err) {
      if (delay === undefined || init?.signal?.aborted) throw err;
    }
    await new Promise((r) => setTimeout(r, delay));
  }
}

export const supabase = createClient(supabaseUrl, supabaseKey, {
  global: { fetch: fetchWithRetry },
});
