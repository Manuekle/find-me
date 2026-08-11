import { adminUsers } from "@/server/admin";
import { RoleForm } from "@/components/AdminForms";
import { roleLabel } from "@/lib/safe";
import { formatDate } from "@/lib/utils";
import { EmptyState } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function AdminUsuariosPage() {
  const users = await adminUsers();

  return (
    <div>
      <h2 className="text-xl font-extrabold mb-4">Usuarios</h2>
      <p className="text-sm text-ink-soft mb-4">
        Los roles se otorgan manualmente. Nadie puede auto-asignarse ADMIN.
      </p>
      {users.length === 0 && <EmptyState title="Sin usuarios" />}
      <div className="card !p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-soft border-b-2 border-line bg-paper-2">
              <th className="py-2 px-3">Nombre</th>
              <th className="py-2 px-3">Correo</th>
              <th className="py-2 px-3">Rol</th>
              <th className="py-2 px-3">Registro</th>
              <th className="py-2 px-3">Acción</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line">
                <td className="py-2 px-3 font-semibold">{u.name}</td>
                <td className="py-2 px-3">{u.email}</td>
                <td className="py-2 px-3">{roleLabel(u.role)}</td>
                <td className="py-2 px-3">{formatDate(u.created_at)}</td>
                <td className="py-2 px-3">
                  {u.role === "ADMIN" ? <span className="text-ink-soft text-xs">—</span> : <RoleForm userId={u.id} current={u.role} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
