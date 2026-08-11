export const metadata = { title: "Política de privacidad — Encuentra" };

export default function PrivacidadPage() {
  return (
    <div className="max-w-3xl mx-auto prose-headings:font-extrabold space-y-6">
      <h1 className="text-3xl font-extrabold">Política de privacidad</h1>
      <p className="text-ink-soft">
        Encuentra trata datos personales bajo la Ley 1581 de 2012 y normas complementarias de Colombia.
        Privacy by Design: minimización, finalidad, consentimiento, control de acceso, auditoría y eliminación.
      </p>

      <section className="card">
        <h2 className="font-extrabold text-lg">1. Finalidad del tratamiento</h2>
        <p className="text-sm mt-2">
          Reunir a personas y familias durante emergencias en Colombia: registrar búsquedas, reportes de personas
          encontradas, confirmaciones de estar a salvo y facilitar la comunicación segura entre partes autorizadas.
          La plataforma es independiente y no reemplaza los mecanismos oficiales.
        </p>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">2. Datos que tratamos y clasificación</h2>
        <ul className="text-sm mt-2 space-y-2 list-disc pl-5">
          <li><strong>Públicos:</strong> nombre, foto (con consentimiento), municipio, estado del caso, nivel de verificación.</li>
          <li><strong>Privados:</strong> teléfono y relación del contacto, descripciones detalladas — visibles solo para la familia autorizada y moderadores.</li>
          <li><strong>Altamente sensibles:</strong> documento, dirección, ubicación exacta, datos médicos — no se recopilan por defecto.</li>
          <li><strong>Menores de edad:</strong> capa especial de protección. No se publican dirección, colegio, rutinas, ubicación exacta ni datos de contacto.</li>
        </ul>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">3. Consentimiento y revocación</h2>
        <p className="text-sm mt-2">
          Al crear un reporte autorizas la publicación de datos básicos y el tratamiento de tus datos de contacto.
          Puedes revocar: retira el reporte de la vista pública desde la gestión del caso o escribe a
          privacidad@encuentra.co. La revocación no afecta tratamientos previos legalmente permitidos.
        </p>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">4. Derechos del titular</h2>
        <ul className="text-sm mt-2 space-y-2 list-disc pl-5">
          <li>Conocer, actualizar y rectificar tus datos.</li>
          <li>Solicitar prueba de la autorización.</li>
          <li>Revocar la autorización y solicitar supresión cuando proceda.</li>
          <li>Exportar tus datos (formato JSON) escribiendo a privacidad@encuentra.co.</li>
        </ul>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">5. Seguridad y retención</h2>
        <p className="text-sm mt-2">
          Contraseñas con hash, sesiones firmadas, autorización verificada en cada acción del servidor, auditoría
          append-only, límites de intentos, validación de imágenes y cifrado en tránsito. Los casos cerrados se
          conservan para trazabilidad; puedes solicitar su supresión.
        </p>
      </section>

      <section className="card">
        <h2 className="font-extrabold text-lg">6. Contacto</h2>
        <p className="text-sm mt-2">
          Responsable del tratamiento: equipo Encuentra · privacidad@encuentra.co.
          Autoridad de control en Colombia: Superintendencia de Industria y Comercio (SIC).
        </p>
      </section>
    </div>
  );
}
