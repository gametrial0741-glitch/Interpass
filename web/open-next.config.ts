// Cloudflare Workers build (OpenNext). This initial deployment uses the
// non-persistent cache so it does not require a paid/usage-billed R2 subscription.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import memoryQueue from "@opennextjs/cloudflare/overrides/queue/memory-queue";

export default defineCloudflareConfig({
  // Start without a paid/usage-billed R2 subscription. Revalidation falls back
  // to the Worker runtime's non-persistent cache until R2 is enabled later.
  incrementalCache: "dummy",
  queue: memoryQueue,
});
