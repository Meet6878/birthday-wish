import { connection } from "next/server";

/**
 * The server's clock for this request. Waits for a real request first, so the
 * time is never frozen into prerendered HTML (Cache Components). Lock checks
 * always use this, never the visitor's clock.
 */
export async function requestNow() {
  await connection();
  return Date.now();
}
