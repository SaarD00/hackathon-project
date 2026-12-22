/**
 * TODO(paid-tier): Implement asynchronous multi-screen generation via the
 * Gemini Batch API (50% token discount on paid tier).
 *
 * NOTE: Batch API is NOT available on the Google AI Studio Free Tier.
 * Do not invoke live batch jobs when AI_PROVIDER_MODE === "gemini-dev".
 */

export interface BatchScreenJob {
  jobId: string;
  projectId: string;
  frameIds: string[];
  model: string;
  status: "queued" | "running" | "completed" | "failed";
  createdAt: number;
}

export interface BatchQueueAdapter {
  enqueueMultiScreen(params: {
    projectId: string;
    frameIds: string[];
    model?: string;
  }): Promise<BatchScreenJob>;
  getJobStatus(jobId: string): Promise<BatchScreenJob | null>;
}

export const batchQueue: BatchQueueAdapter = {
  async enqueueMultiScreen() {
    throw new Error(
      "TODO(paid-tier): Batch API multi-screen jobs require a paid Gemini billing tier."
    );
  },
  async getJobStatus() {
    return null;
  },
};
