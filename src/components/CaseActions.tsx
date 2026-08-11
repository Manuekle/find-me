"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { cerrarCaso } from "@/actions/cases";
import { Button } from "./ui";

export function ShareButton() {
  const [err, setErr] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-secondary"
      onClick={async () => {
        try {
          await navigator.share({ title: document.title, url: window.location.href });
        } catch {
          try {
            await navigator.clipboard.writeText(window.location.href);
          } catch {
            setErr(true);
          }
        }
      }}
    >
      Compartir
      {err && <span className="text-danger"> · copia la URL</span>}
    </button>
  );
}

export function CloseCaseButton({ caseId, caseNumber }: { caseId: string; caseNumber: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <Button
        variant="ghost"
        disabled={busy}
        onClick={async () => {
          if (!window.confirm(`¿Confirmas que el caso ${caseNumber} puede cerrarse? La persona fue localizada o está a salvo.`)) return;
          setBusy(true);
          setErr(null);
          const res = await cerrarCaso({ case_id: caseId, outcome: "reunited" });
          setBusy(false);
          if (!res.ok) {
            setErr(res.error);
            return;
          }
          router.refresh();
        }}
      >
        {busy ? "Cerrando…" : "Cerrar caso"}
      </Button>
      {err && <p className="text-danger text-sm mt-1">{err}</p>}
    </>
  );
}
