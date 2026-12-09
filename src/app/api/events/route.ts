import { proxyEvent } from "@/lib/eventApi.server";

// Public event list. The admin-only variant needs an x-admin-key, which must never be sent from here.
export async function GET() {
  return proxyEvent("/event");
}
