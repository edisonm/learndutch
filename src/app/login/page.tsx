import { usesDirectoryAccounts } from "@/lib/server/auth-provider";
import { LoginForm } from "./login-form";

export default function LoginPage() {
  return (
    <section className="card card-lg login-card">
      <LoginForm directory={usesDirectoryAccounts()} />
    </section>
  );
}
