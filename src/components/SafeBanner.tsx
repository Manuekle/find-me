import { OFFICIAL_LINKS, RND_NOTICE } from "@/lib/constants";

/** Aviso institucional permanente: no sustituye al RND ni a las autoridades. */
export function SafeBanner() {
  return (
    <div className="notice" role="note">
      <p className="font-bold mb-1">Aviso importante</p>
      <p>{RND_NOTICE}</p>
      <p className="mt-1.5">
        Los casos oficiales deben reportarse también ante las autoridades:
        {OFFICIAL_LINKS.map((l) => (
          <span key={l.href}>{" "}<a href={l.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 font-semibold">{l.name}</a>,</span>
        ))}
      </p>
    </div>
  );
}
