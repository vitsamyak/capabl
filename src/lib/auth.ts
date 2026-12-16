import "server-only";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { authorizeJudgeDemoProof } from "@/lib/demo/judge-auth";
import { syncGitHubUserIdentity } from "@/lib/github/connection";
import { encryptSecret } from "@/lib/security/crypto";
import {
  authorizeCredentials,
  isSessionInvalidatedByPasswordReset,
} from "@/lib/security/credentials-auth";
import { ensureUserProvisioned } from "@/lib/security/user-provisioning";

function secureAccountTokens<T extends Record<string, unknown>>(account: T): T {
  return {
    ...account,
    ...(typeof account.access_token === "string"
      ? { access_token: encryptSecret(account.access_token) }
      : {}),
    ...(typeof account.refresh_token === "string"
      ? { refresh_token: encryptSecret(account.refresh_token) }
      : {}),
    ...(typeof account.id_token === "string"
      ? { id_token: encryptSecret(account.id_token) }
      : {}),
  };
}

const baseAdapter = PrismaAdapter(db);
const encryptedAdapter: typeof baseAdapter = {
  ...baseAdapter,
  linkAccount(account) {
    return baseAdapter.linkAccount!(secureAccountTokens(account));
  },
};

const providers = [
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? [
        Google({
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          authorization: {
            params: { prompt: "select_account" },
          },
        }),
      ]
    : []),
  ...(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
    ? [
        GitHub({
          clientId: process.env.GITHUB_CLIENT_ID,
          clientSecret: process.env.GITHUB_CLIENT_SECRET,
          authorization: {
            params: { scope: "read:user user:email public_repo" },
          },
        }),
      ]
    : []),
  Credentials({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
      totpCode: { label: "Authenticator Code", type: "text" },
      backupCode: { label: "Recovery Code", type: "text" },
    },
    async authorize(rawCredentials) {
      return authorizeCredentials(rawCredentials);
    },
  }),
  Credentials({
    id: "judge-demo",
    name: "Judge Demo",
    credentials: {
      tokenId: { label: "Token ID", type: "text" },
      userId: { label: "User ID", type: "text" },
      rawSecret: { label: "Secret", type: "password" },
    },
    async authorize(rawCredentials) {
      return authorizeJudgeDemoProof(rawCredentials);
    },
  }),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: encryptedAdapter,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/auth",
    newUser: "/onboarding",
  },
  providers,
  callbacks: {
    async signIn({ user, account }) {
      if (
        account &&
        account.provider !== "credentials" &&
        account.provider !== "judge-demo"
      ) {
        const lookup = user?.id
          ? { id: user.id }
          : user?.email
            ? { email: user.email.toLowerCase() }
            : null;
        if (lookup) {
          const existing = await db.user.findUnique({
            where: lookup,
            select: { isDemo: true, role: true },
          });
          if (existing?.isDemo || existing?.role === "judge_demo") {
            return false;
          }
        }
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        token.pwdTs = Date.now();
        token.revoked = false;
      }

      if (token.sub) {
        const dbUser = await db.user.findUnique({
          where: { id: token.sub },
          select: {
            passwordUpdatedAt: true,
            isDemo: true,
            role: true,
            demoLastActiveAt: true,
          },
        });
        const issuedAtMs =
          typeof token.pwdTs === "number"
            ? token.pwdTs
            : typeof token.iat === "number"
              ? token.iat * 1000
              : 0;

        if (
          !dbUser ||
          isSessionInvalidatedByPasswordReset(issuedAtMs, dbUser.passwordUpdatedAt)
        ) {
          token.revoked = true;
          delete token.sub;
        } else {
          token.isDemo = dbUser.isDemo;
          token.role = dbUser.role;
          if (
            dbUser.isDemo &&
            (!dbUser.demoLastActiveAt ||
              Date.now() - dbUser.demoLastActiveAt.getTime() > 5 * 60 * 1000)
          ) {
            await db.user
              .update({
                where: { id: token.sub },
                data: { demoLastActiveAt: new Date() },
              })
              .catch(() => {});
          }
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token.revoked || !token.sub) {
        return {
          ...session,
          user: undefined as unknown as typeof session.user,
        };
      }
      if (session.user && token.sub) {
        session.user.id = token.sub;
        session.user.isDemo = Boolean(token.isDemo);
        session.user.role =
          typeof token.role === "string" ? token.role : "user";
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (user.id) {
        await ensureUserProvisioned(user.id);
      }
    },
    async linkAccount({ user, account, profile }) {
      if (account.provider === "github" && user.id) {
        await syncGitHubUserIdentity({ userId: user.id, account, profile });
      }
    },
    async signIn({ user, account, profile }) {
      if (user.id && account?.provider !== "judge-demo") {
        await ensureUserProvisioned(user.id);
      }
      if (account?.provider === "github" && user.id) {
        await syncGitHubUserIdentity({ userId: user.id, account, profile });
      }
    },
  },
});

export const isGoogleOAuthEnabled = Boolean(
  process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
);

export const isGitHubOAuthEnabled = Boolean(
  process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET
);
