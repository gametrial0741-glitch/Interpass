import { LoginForm } from "./LoginForm";

export const metadata = { title: "Admin login", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="adm adm-login">
      <h1>InterPass admin</h1>
      <p className="adm-soft">Editors only.</p>
      <LoginForm />
    </main>
  );
}
