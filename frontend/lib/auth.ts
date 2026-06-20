import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import { requirePublicApiBaseUrl } from "@/lib/api";

type BackendLoginResponse = Readonly<{
  access_token: string;
  token_type: string;
  user: { id: string; email: string; name: string | null };
}>;

function isBackendLoginResponse(value: unknown): value is BackendLoginResponse {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const v = value as Record<string, unknown>;
  if (typeof v.access_token !== "string" || typeof v.user !== "object" || v.user === null) {
    return false;
  }
  const u = v.user as Record<string, unknown>;
  return typeof u.id === "string" && typeof u.email === "string";
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  secret: process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "credentials",
      name: "Email and password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") {
          return null;
        }
        const res = await fetch(`${requirePublicApiBaseUrl()}/api/v1/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (!res.ok) {
          return null;
        }
        const data: unknown = await res.json();
        if (!isBackendLoginResponse(data)) {
          return null;
        }
        return {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name ?? undefined,
          accessToken: data.access_token,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        if ("accessToken" in user) {
          const withToken = user as { accessToken?: string };
          if (withToken.accessToken) {
            token.accessToken = withToken.accessToken;
          }
        }
        if (typeof user.email === "string") {
          token.email = user.email;
        }
        if (user.name !== undefined && user.name !== null) {
          token.name = user.name;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.sub ?? "");
        if (typeof token.email === "string") {
          session.user.email = token.email;
        }
        if (typeof token.name === "string") {
          session.user.name = token.name;
        }
      }
      session.accessToken =
        typeof token.accessToken === "string" ? token.accessToken : "";
      return session;
    },
  },
});
