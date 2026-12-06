import { redirect } from "next/navigation";

// "Me" moved into /profile.
export default function Page() { redirect("/profile"); }
