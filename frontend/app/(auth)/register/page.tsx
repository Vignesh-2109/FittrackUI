"use client";

import type { ReactElement } from "react";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { registerWithEmailPassword } from "@/lib/api";

export default function RegisterPage(): ReactElement {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password too short", { description: "Use at least 8 characters for security." });
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match", { description: "Re-enter the same password in both fields." });
      return;
    }
    setIsSubmitting(true);
    try {
      const reg = await registerWithEmailPassword({
        email,
        password,
        name: name.trim() || undefined,
      });
      if (!reg.ok) {
        toast.error("Could not create account", { description: reg.message });
        return;
      }
      const sign = await signIn("credentials", {
        email,
        password,
        redirect: false,
        callbackUrl: "/profiles",
      });
      if (sign?.error) {
        toast.warning("Account created", { description: "Please sign in manually with your new password." });
        router.push("/login");
        return;
      }
      toast.success("You are all set", { description: "Taking you to your profiles…" });
      router.push("/profiles");
      router.refresh();
    } catch {
      toast.error("Something went wrong", { description: "Try again in a moment." });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <Image src="/fittrack-mark.svg" alt="" width={40} height={40} />
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white">Create account</h1>
            <p className="text-sm text-zinc-500">A few fields — then you can build your first profile.</p>
          </div>
        </div>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <Input
            label="Display name (optional)"
            name="name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(ev) => setName(ev.target.value)}
          />
          <Input
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            required
          />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
            required
          />
          <Input
            label="Confirm password"
            name="confirm"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(ev) => setConfirm(ev.target.value)}
            required
          />
          <Button
            type="submit"
            label="Create account"
            isLoading={isSubmitting}
            className="w-full"
            icon={<UserPlus className="h-4 w-4 opacity-90" aria-hidden />}
          />
        </form>
        <p className="mt-6 text-center text-sm text-zinc-500">
          Already registered?{" "}
          <Link className="font-medium text-accent hover:underline" href="/login">
            Sign in
          </Link>
        </p>
      </Card>
    </main>
  );
}
