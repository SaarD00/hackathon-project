import { convexAuthNextjsToken } from "@convex-dev/auth/nextjs/server";
import { fetchMutation } from "convex/nextjs";
import { NextRequest, NextResponse } from "next/server";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";

interface UpdateProjectRequest {
  projectId: string;
  userId?: string;
  shapesData: {
    shapes: Record<string, unknown>;
    tool: string;
    selected: Record<string, unknown>;
    frameCounter: number;
  };
  viewportData?: {
    scale: number;
    translate: { x: number; y: number };
  };
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as UpdateProjectRequest;
    const { projectId, shapesData, viewportData } = body;

    if (!projectId || !shapesData) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate Convex ID shape before hitting Convex validator
    if (!/^[a-z0-9]{20,}$/i.test(projectId.trim())) {
      return NextResponse.json(
        { success: false, error: "Invalid projectId format" },
        { status: 400 }
      );
    }

    let token: string | undefined;
    try {
      token = (await convexAuthNextjsToken()) ?? undefined;
    } catch {
      token = undefined;
    }

    // Persist directly to Convex so autosave & Ctrl+S work reliably in both
    // local dev and production without requiring an Inngest dev server.
    await fetchMutation(
      api.projects.updateProject,
      {
        projectId: projectId as Id<"projects">,
        sketchesData: shapesData,
        viewportData: viewportData ?? undefined,
      },
      token ? { token } : undefined
    );

    return NextResponse.json({
      success: true,
      message: "Project saved successfully",
    });
  } catch (error) {
    console.error("Error handling autosave request:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to save project",
      },
      { status: 500 }
    );
  }
}
