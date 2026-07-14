import Link from 'next/link';

export default function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-6xl font-extrabold text-gray-900">403</h1>
          <h2 className="mt-4 text-3xl font-extrabold text-gray-900">
            Accesso Negato
          </h2>
          <p className="mt-2 text-gray-600">
            Non hai i permessi per accedere a questa pagina.
          </p>
        </div>

        <div className="mt-8 space-y-4">
          <Link href="/" className="btn-primary block">
            Torna alla home
          </Link>
          <Link href="/login" className="btn-secondary block">
            Torna al login
          </Link>
        </div>
      </div>
    </div>
  );
}
