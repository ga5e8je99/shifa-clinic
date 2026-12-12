import type { NextAuthConfig } from "next-auth";
import type { Role } from "@prisma/client";

export const authConfig: NextAuthConfig = {
  pages: { signIn: "/ar/login" },
  trustHost: true,
  useSecureCookies: process.env.NODE_ENV === "production",
  secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
  session: { strategy: "jwt", maxAge: 60 * 60 * 12 },
  providers: [],
  callbacks: {
    authorized({ auth }) {
      return Boolean(auth?.user);
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.role = (user as { role?: Role }).role;
        token.doctorId = (user as { doctorId?: string | null }).doctorId ?? null;
        token.patientId = (user as { patientId?: string | null }).patientId ?? null;
        token.nameAr = (user as { nameAr?: string | null }).nameAr ?? null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        session.user.doctorId = (token.doctorId as string | null) ?? null;
        session.user.patientId = (token.patientId as string | null) ?? null;
        session.user.nameAr = (token.nameAr as string | null) ?? null;
      }
      return session;
    },
  },
};
