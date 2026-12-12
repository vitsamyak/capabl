import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { deriveMilestoneStatus } from "@/lib/roadmap/engine";
import { recalculateDigitalTwin } from "@/lib/twin/engine";
import { milestoneTaskToggleSchema } from "@/lib/validation";
import {
  invalidOriginResponse,
  validateRequestOrigin,
} from "@/lib/security/request-origin";

export async function PATCH(req: Request) {
  const originCheck = validateRequestOrigin(req);
  if (!originCheck.valid) {
    return invalidOriginResponse();
  }

  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  try {
    const body = await req.json();
    const parsed = milestoneTaskToggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid task update payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const task = await db.milestoneTask.findFirst({
      where: {
        id: parsed.data.taskId,
        milestone: {
          roadmap: { userId },
        },
      },
      include: {
        milestone: {
          include: {
            tasks: true,
            roadmap: {
              include: {
                milestones: {
                  include: { tasks: true },
                },
              },
            },
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json(
        { error: "Roadmap task not found" },
        { status: 404 }
      );
    }

    const previousMilestoneStatus = task.milestone.status;
    const updatedTasksForMilestone = task.milestone.tasks.map((item) =>
      item.id === task.id
        ? { ...item, completed: parsed.data.completed }
        : item
    );
    const nextMilestoneStatus = deriveMilestoneStatus(updatedTasksForMilestone);

    await db.$transaction(async (tx) => {
      await tx.milestoneTask.update({
        where: { id: task.id },
        data: { completed: parsed.data.completed },
      });

      if (nextMilestoneStatus !== previousMilestoneStatus) {
        await tx.roadmapMilestone.update({
          where: { id: task.milestoneId },
          data: { status: nextMilestoneStatus },
        });
      }

      await tx.careerRoadmap.update({
        where: { id: task.milestone.roadmapId },
        data: { updatedAt: new Date() },
      });

      if (
        nextMilestoneStatus === "completed" &&
        previousMilestoneStatus !== "completed"
      ) {
        await tx.twinActivityEvent.create({
          data: {
            userId,
            kind: "milestone_completed",
            title: `Roadmap Milestone Completed: ${task.milestone.title}`,
            description: `Completed all checklist steps for ${task.milestone.timeframe}.`,
            scoreDelta: 2,
          },
        });
      }
    });

    const refreshedTwin = await recalculateDigitalTwin(userId);

    const allTasks = task.milestone.roadmap.milestones.flatMap((m) =>
      m.id === task.milestoneId ? updatedTasksForMilestone : m.tasks
    );
    const completedTasks = allTasks.filter((t) => t.completed).length;
    const totalTasks = allTasks.length;
    const progressPercent =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    return NextResponse.json({
      taskId: task.id,
      completed: parsed.data.completed,
      milestoneId: task.milestoneId,
      milestoneStatus: nextMilestoneStatus,
      completedTasks,
      totalTasks,
      progressPercent,
      readinessScore: refreshedTwin?.twin.readinessScore ?? 0,
      overallScore: refreshedTwin?.twin.overallScore ?? 0,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to update milestone task right now." },
      { status: 500 }
    );
  }
}
