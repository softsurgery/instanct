import NextAuth, { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import type { ResponseSigninDto } from "api-client";
import { api } from "@/lib/api";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        usernameOrEmail: { label: "Email or Username", type: "text" },
        password: { label: "Password", type: "password" },
        fingerprint: { label: "Device Fingerprint", type: "text" },
        device: { label: "Device Name", type: "text" },
        os: { label: "OS", type: "text" },
      },
      authorize: async (credentials, req) => {
        if (!credentials) return null;
        const { usernameOrEmail, password, fingerprint, device, os } =
          credentials;

        const reqHeaders = req?.headers || {};
        const forwardedFor = reqHeaders["x-forwarded-for"];
        const realIp = reqHeaders["x-real-ip"];
        const userAgent = reqHeaders["user-agent"];

        const forwardHeaders: Record<string, string> = {};
        if (typeof forwardedFor === "string" && forwardedFor) {
          forwardHeaders["x-forwarded-for"] = forwardedFor;
        }
        if (typeof realIp === "string" && realIp) {
          forwardHeaders["x-real-ip"] = realIp;
        }
        if (typeof userAgent === "string" && userAgent) {
          forwardHeaders["user-agent"] = userAgent;
        }

        try {
          const { data } = await api.http.post<ResponseSigninDto>(
            "/auth/sign-in",
            {
              usernameOrEmail,
              password,
              fingerprint: fingerprint || undefined,
              device: device || undefined,
              os: os || undefined,
            },
            { headers: forwardHeaders },
          );
          return {
            ...data.user,
            access_token: data.access_token,
            refresh_token: data.refresh_token,
          };
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } catch (err: any) {
          throw new Error(
            err?.response?.data?.message || "Invalid credentials",
          );
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.access_token = user.access_token;
        token.refresh_token = user.refresh_token;
        token.id = user.id;
        token.email = user.email;
        token.username = user.username;
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.access_token = token.access_token;
        session.user.refresh_token = token.refresh_token;
        session.user.id = token.id;
        session.user.email = token.email;
        session.user.username = token.username;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET as string,
};

export default NextAuth(authOptions);
