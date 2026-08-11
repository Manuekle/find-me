export const metadata = { title: "Términos y condiciones — Encuentra" };

export default function TerminosPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h1 className="text-3xl font-extrabold">Términos y condiciones</h1>

      <section className="card">
        <h2 className="font-extrabold text-lg">1. Naturaleza de la plataforma</h2>
        <p className="text-sm mt-2">
          Encuentra es una plataforma tecnológica de apoyo comunitario. Es independiente y <strong>no reemplaza</strong>
          el Registro Nacional de Desaparecidos (RND) ni los mecanismos oficiales de reporte (Policía, Fiscalía,
          Medicina Legal y demás autoridades). Los casos oficiales deben reportarse también ante las autoridades
          correspondientes.
        </p>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">2. Veracidad y verificación</h2>
        <p className="text-sm mt-2">
          La información proviene de reportes comunitarios y se muestra con su nivel de verificación. Ningún reporte
          se presenta como oficial salvo que exista integración oficial verificable. Prohibido publicar acusaciones,
          señalamientos, datos de terceros sin autorización, teléfonos o direcciones privadas.
        </p>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">3. Coincidencias e IA</h2>
        <p className="text-sm mt-2">
          El sistema puede señalar <em>posibles coincidencias</em> entre reportes. La IA nunca declara que dos
          personas son la misma: toda coincidencia requiere verificación humana antes de actuar.
        </p>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">4. Uso responsable</h2>
        <ul className="text-sm mt-2 space-y-2 list-disc pl-5">
          <li>No crear falsas alertas ni reportes duplicados intencionales.</li>
          <li>No usar la plataforma para persecución, acoso o vigilancia.</li>
          <li>No intentar acceder a datos privados de casos ajenos.</li>
          <li>Proteger especialmente la información de menores: su seguridad tiene prioridad sobre la difusión.</li>
        </ul>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">5. Responsabilidad</h2>
        <p className="text-sm mt-2">
          Encuentra facilita el encuentro entre personas pero no garantiza resultados. Los reportes no verificados
          pueden contener errores. En emergencias, contacta además a las autoridades locales.
        </p>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">6. Eliminación de cuenta</h2>
        <p className="text-sm mt-2">
          Puedes solicitar la eliminación de tu cuenta y la supresión de tus datos cuando corresponda. Los registros
          de auditoría se conservan por razones legales y de seguridad.
        </p>
      </section>
    </div>
  );
}
