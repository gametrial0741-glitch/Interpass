import { HomePage } from "@/components/HomePage";

export const revalidate = 3600; // ISR; countdowns also recompute on the client

export default function Page() {
  return <HomePage country="all" />;
}
