"use client";

import { Toaster } from "sonner";

export function ToastHost(): JSX.Element {
  return (
    <Toaster
      theme="dark"
      richColors
      closeButton
      position="top-center"
      expand={false}
      gap={10}
      toastOptions={{
        classNames: {
          toast:
            "group font-[family-name:var(--font-dm-sans)] border border-white/10 bg-ink-raised/95 text-zinc-100 shadow-card backdrop-blur-md",
          title: "text-white font-medium",
          description: "text-zinc-400 text-sm",
          actionButton: "bg-accent text-ink font-medium",
          cancelButton: "text-zinc-400",
          closeButton: "text-zinc-500 hover:text-white border-white/10",
        },
      }}
    />
  );
}
