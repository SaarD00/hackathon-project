"use client";

import dynamic from "next/dynamic";

const InfiniteCanvas = dynamic(() => import("./index"), { ssr: false });

export function ClientCanvasWrapper() {
  return <InfiniteCanvas />;
}
