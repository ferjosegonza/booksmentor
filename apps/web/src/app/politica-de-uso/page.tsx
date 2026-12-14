import Link from 'next/link'

export default function UsagePolicyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 text-gray-800">
      <Link href="/auth/register" className="text-blue-700 hover:underline">
        ← Volver al registro
      </Link>
      <h1 className="mt-8 text-3xl font-bold">Política de Uso de BookMentor</h1>
      <p className="mt-2 text-sm text-gray-500">Versión 1.0</p>

      <section className="mt-8 space-y-4">
        <h2 className="text-xl font-semibold">Contenido generado por IA</h2>
        <p>
          Las enseñanzas y traducciones pueden contener errores o interpretaciones inexactas.
          El contenido generado queda sujeto a revisión antes de estar disponible. BookMentor
          no reproduce ni almacena texto protegido de los libros.
        </p>
        <h2 className="text-xl font-semibold">Uso responsable</h2>
        <p>
          El contenido es informativo y educativo; no sustituye asesoramiento médico,
          psicológico, financiero, legal ni profesional. Verifica la información importante
          y consulta a profesionales calificados cuando sea necesario.
        </p>
        <h2 className="text-xl font-semibold">Propiedad intelectual</h2>
        <p>
          Los usuarios deben respetar los derechos de autor y utilizar el contenido recibido
          para fines personales y educativos, sin reproducirlo o comercializarlo sin permiso.
        </p>
        <h2 className="text-xl font-semibold">Datos personales</h2>
        <p>
          BookMentor procesa los datos necesarios para crear la cuenta y prestar el servicio.
          No ingreses información sensible en solicitudes de generación o traducción.
        </p>
        <h2 className="text-xl font-semibold">Planes y disponibilidad</h2>
        <p>
          Los límites del plan y la disponibilidad de funciones pueden cambiar. En esta
          versión, los pagos y los envíos por correo están deshabilitados.
        </p>
        <p className="border-t pt-4 text-sm text-gray-600">
          Este texto es informativo y no reemplaza una revisión legal profesional antes de
          ofrecer el servicio al público.
        </p>
      </section>
    </main>
  )
}
