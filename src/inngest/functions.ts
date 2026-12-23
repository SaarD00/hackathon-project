// src/inngest/functions.ts
import { fetchMutation } from "convex/nextjs";
import { inngest } from "./client";
import { api } from "../../convex/_generated/api";

export const autosaveProjectWorkflow = inngest.createFunction(
  {
    id: "autosave-project-workflow",
    triggers: { event: "project/autosave.requested" },
  },
  async ({ event }) => {
    const { projectId, shapesData, viewportData } = event.data;
    try {
      await fetchMutation(api.projects.updateProject, {
        projectId,
        sketchesData: shapesData,
        viewportData: viewportData,
      });

      return {
        message: `Project ${projectId} autosaved successfully`,
        success: true,
      };
    } catch {
      return {
        message: `Failed to autosave project ${projectId}`,
        success: false,
      };
    }
  }
);
