import { HomePage } from "@/components/HomePage";

export const revalidate = 300; // ISR (5 min, so admin edits show without a tag cache); countdowns also recompute on the client

export default function Page() {
  return <HomePage country="all" />;
}
