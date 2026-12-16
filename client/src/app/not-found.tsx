import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-5xl font-bold tracking-tight">404</h1>
      <p className="text-lg text-neutral-600 dark:text-neutral-300">
        No pudimos encontrar el recurso solicitado.
      </p>
      <Link
        href="/"
        className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-300"
      >
        Volver al inicio
      </Link>
    </main>
  );
}
