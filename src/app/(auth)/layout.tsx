/**
 * Centered shell for the auth flows — no bottom nav, store accent
 * still themes the heading colours.
 */
export default function AuthLayout({
  children,
}: { children: React.ReactNode }) {
  return (
    <main className="min-h-dvh bg-white">
      <div className="mx-auto max-w-md px-6 pt-12 pb-16">{children}</div>
    </main>
  );
}
