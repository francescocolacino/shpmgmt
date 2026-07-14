import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4">
      <div className="max-w-md w-full space-y-8 text-center">
        <div>
          <h1 className="text-6xl font-extrabold text-gray-900">404</h1>
          <h2 className="mt-4 text-3xl font-extrabold text-gray-900">
            Pagina non trovata
          </h2>
          <p className="mt-2 text-gray-600">
            La pagina che stai cercando non esiste.
          </p>
        </div>

        <Link href="/" className="btn-primary inline-block">
          Torna alla home
        </Link>
      </div>
    </div>
  );
}
