import { Loader2 } from "lucide-react";

const Loading = () => {
  return (
    <div className="min-h-screen bg-[#050509] text-[#E4E1EE] flex items-center justify-center relative overflow-hidden">
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[340px] rounded-full bg-[#4F46E5]/15 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative z-10 flex flex-col items-center gap-4 text-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#818CF8]" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-[#F2F1FA]">Loading Workspace</p>
          <p className="text-xs text-[#8E92A4]">Preparing your Drawply canvases...</p>
        </div>
      </div>
    </div>
  );
};

export default Loading;
