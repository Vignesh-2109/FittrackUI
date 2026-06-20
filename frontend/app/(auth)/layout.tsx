import type { ReactNode } from "react";

export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>): JSX.Element {
  return <div className="mesh-bg min-h-screen">{children}</div>;
}
