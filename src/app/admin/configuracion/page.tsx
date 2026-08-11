import { getSetting } from "@/server/admin";
import { NoticeForm, RelaunchButton } from "@/components/AdminForms";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminConfiguracionPage() {
  await requireRole("ADMIN");
  const notice = await getSetting("site_notice");
  const initial = typeof notice?.value.text === "string" ? notice.value.text : "";

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-extrabold mb-4">Aviso público</h2>
        <NoticeForm initial={initial} />
      </div>
      <div>
        <h2 className="text-xl font-extrabold mb-2">Matching</h2>
        <p className="text-sm text-ink-soft mb-3">
          Re-ejecuta el motor de coincidencias sobre todos los casos abiertos. La IA solo propone; los moderadores deciden.
        </p>
        <RelaunchButton />
      </div>
    </div>
  );
}
