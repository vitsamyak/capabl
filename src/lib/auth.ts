import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { encryptSecret } from "@/lib/security/crypto";
import {
  authorizeCredentials,
  isSessionInvalidatedByPasswordReset,
} from "@/lib/security/credentials-auth";

const baseAdapter = PrismaAdapter(db);
const encryptedAdapter: typeof baseAdapter = {
  ...baseAdapter,
  linkAccount(account) {
    const securedAccount = {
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
    return baseAdapter.linkAccount!(securedAccount);
  },
};

const providers = [
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? [
        Google({
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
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
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: encryptedAdapter,
  session: { strategy: "jwt" },
  pages: {
    signIn: "/auth",
  },
  providers,
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.sub = user.id;
        token.pwdTs = Date.now();
        token.revoked = false;
        return token;
      }

      if (token.sub) {
        const dbUser = await db.user.findUnique({
          where: { id: token.sub },
          select: { passwordUpdatedAt: true },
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
      }
      return session;
    },
  },
  events: {
    async linkAccount({ user, account, profile }) {
      if (account.provider === "github" && user.id) {
        const login =
          profile && typeof (profile as { login?: unknown }).login === "string"
            ? (profile as { login: string }).login
            : null;
        await db.user.update({
          where: { id: user.id },
          data: {
            githubUsername: login,
            githubConnectedAt: new Date(),
          },
        });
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
