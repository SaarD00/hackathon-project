"use client";
import React from "react";
import { ProjectPreview } from "@webprodigies/flute/preview";
import { sceneModules } from "./catalog";
// Host-owned development flag: no process, Vite or Electron globals in this adapter.
export function FluteProjectPreview({ children, enabled, active, ...props }) {
  if (!enabled) return children;
  return <ProjectPreview {...props} projectId="e34972ce-018c-4545-96f8-0688ce53caaf" enabled={enabled} active={active} sceneModules={sceneModules}>{children}</ProjectPreview>;
}
