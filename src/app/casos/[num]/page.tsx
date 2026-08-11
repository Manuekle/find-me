import { notFound } from "next/navigation";
import { getCaseByNumber, getPhotos, getContacts, qrTokenForCase } from "@/server/cases";
import { getAuthUser, isModerator } from "@/lib/auth";
import { canManageCase, canViewPrivate } from "@/lib/safe";
import { PublicCase } from "@/components/PublicCase";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ num: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function CasoPage({ params, searchParams }: Props) {
  const { num } = await params;
  const sp = await searchParams;
  const c = await getCaseByNumber(num);
  if (!c || !c.public_share) notFound();

  const user = await getAuthUser();
  const canManage = user ? await canManageCase(user, c) : false;
  const privateOk = user ? await canViewPrivate(user, c.id) : false;
  const photos = await getPhotos(c.id);
  const contacts = user && (privateOk || isModerator(user)) ? await getContacts(c.id) : [];
  const qrToken = user && canManage ? await qrTokenForCase(c.id, user) : null;

  return (
    <div className="max-w-5xl mx-auto">
      <PublicCase
        c={c}
        photos={photos}
        contacts={contacts}
        canManage={canManage}
        qrToken={qrToken}
        isNew={sp.nuevo === "1"}
      />
    </div>
  );
}
