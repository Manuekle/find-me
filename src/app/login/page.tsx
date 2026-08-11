import { Suspense } from "react";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Entrar — Encuentra" };

export default function LoginPage() {
  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-3xl font-extrabold mb-6 text-center">Entrar</h1>
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
