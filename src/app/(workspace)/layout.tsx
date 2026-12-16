import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";
import { SessionProviderWrapper } from "@/components/providers/SessionProviderWrapper";

export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/auth");
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      name: true,
      email: true,
      targetRole: true,
      isDemo: true,
      digitalTwins: {
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: { readinessScore: true },
      },
    },
  });

  if (!user) {
    redirect("/auth");
  }

  return (
    <SessionProviderWrapper>
      <AppShell
        user={{
          name: user?.name ?? session.user.name,
          email: user?.email ?? session.user.email,
          targetRole: user?.targetRole ?? "Senior Full-Stack Engineer",
          readinessScore: user?.digitalTwins[0]?.readinessScore ?? 0,
          isDemo: Boolean(user?.isDemo || session.user.isDemo),
        }}
      >
        {children}
      </AppShell>
    </SessionProviderWrapper>
  );
}
