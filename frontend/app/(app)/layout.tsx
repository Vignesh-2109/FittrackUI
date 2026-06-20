import type { ReactNode } from "react";

export default function AppShellLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>): JSX.Element {
  return (
    <div className="mesh-bg relative min-h-screen">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(9,9,11,0)_0%,#09090b_65%)]" aria-hidden />
      <div className="relative z-10">{children}</div>
    </div>
  );
}
