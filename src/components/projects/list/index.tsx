"use client";

import "@/app/landing.css";
import { useProjectCreation } from "@/hooks/use-project";
import { useAppSelector } from "@/redux/store";
import { useDashboardSearchQuery } from "@/lib/dashboard-search";
import { formatDistanceToNow } from "date-fns";
import { Plus, X } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";

interface ProjectItem {
  _id: string;
  name: string;
  thumbnail?: string;
  createdAt?: string | number;
  lastModified?: string | number;
  projectNumber?: number;
}

type FilterType = "all" | "recent";

function formatRelativeTime(rawDate: string | number | undefined): string {
  if (!rawDate) return "Just now";
  const parsed = new Date(rawDate);
  if (isNaN(parsed.getTime())) return "Just now";
  if (Date.now() - parsed.getTime() < 45_000) return "Just now";
  return formatDistanceToNow(parsed, { addSuffix: true });
}

/**
 * Featured left-column mini Drawply workspace preview matching drawply_dashboard_refined.html.
 */
function FeaturedCanvasPreview({ thumbnail }: { thumbnail?: string }) {
  if (thumbnail) {
    return (
      <div className="relative flex-1 w-full h-full bg-[#050508] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={thumbnail} alt="" className="w-full h-full object-cover" />
        <div className="shimmer-card-refined absolute inset-0 z-20" aria-hidden="true" />
      </div>
    );
  }

  return (
    <>
      {/* Mini Drawply Workspace Chrome */}
      <div className="h-6 px-3 border-b border-[#3D3D4E]/30 flex items-center gap-1.5 bg-[#11111A]/70">
        <span className="w-1.5 h-1.5 rounded-full bg-[#918FA1]/50" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#918FA1]/50" />
        <span className="w-1.5 h-1.5 rounded-full bg-[#918FA1]/50" />
      </div>

      <div className="flex-1 grid grid-cols-12">
        {/* Left Layer Rail */}
        <div className="col-span-3 border-r border-[#3D3D4E]/30 p-3 flex flex-col gap-2 bg-[#11111A]/30">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-[4px] bg-[#C3C0FF]/60 shrink-0" />
            <div className="h-1.5 w-14 rounded-[4px] bg-[#E4E1EE]/50" />
          </div>
          <div className="pl-3 flex flex-col gap-1.5">
            <div className="h-1.5 w-12 rounded-[4px] bg-[#3D3D4E]/60" />
            <div className="h-1.5 w-10 rounded-[4px] bg-[#3D3D4E]/40" />
            <div className="h-1.5 w-11 rounded-[4px] bg-[#3D3D4E]/40" />
          </div>
        </div>

        {/* Center Canvas with Realistic Subscription Artboard + Shimmer */}
        <div className="col-span-9 canvas-dot-grid-sm relative flex flex-col items-center justify-center p-5 gap-3">
          <div className="relative w-full max-w-[256px] rounded-[12px] bg-[#181824] border border-[#C3C0FF]/50 p-3.5 shadow-lg overflow-hidden">
            <div className="shimmer-card-refined absolute inset-0 z-20" aria-hidden="true" />
            <div className="relative z-10 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <div className="h-2 w-20 rounded-[4px] bg-[#E4E1EE]/80" />
                  <div className="h-1.5 w-28 rounded-[4px] bg-[#3D3D4E]/70" />
                </div>
                <span className="px-1.5 py-0.5 rounded-full bg-[#4F46E5]/60 border border-[#C3C0FF]/40 font-dp-code text-[11px] leading-[15px] text-[#C3C0FF]">
                  Pro
                </span>
              </div>
              <div className="border-t border-[#3D3D4E]/40 pt-2 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF]" />
                  <div className="h-1.5 w-24 rounded-[4px] bg-[#C7C4D8]/50" />
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF]" />
                  <div className="h-1.5 w-20 rounded-[4px] bg-[#C7C4D8]/40" />
                </div>
              </div>
              <div className="pt-1 flex items-center justify-between gap-2">
                <div className="h-2.5 w-12 rounded-[4px] bg-[#E4E1EE]/70" />
                <div className="h-5 w-20 rounded-[4px] bg-[#4F46E5] border border-[#C3C0FF]/50" />
              </div>
            </div>
          </div>

          {/* Mini Prompt Dock */}
          <div className="w-44 h-5 rounded-full bg-[#222232]/90 border border-[#3D3D4E]/50 px-2.5 flex items-center justify-between">
            <div className="h-1.5 w-20 rounded-[4px] bg-[#3D3D4E]/60" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5]" />
          </div>
        </div>
      </div>
    </>
  );
}

/**
 * 4 crisp artboard schematics from drawply_dashboard_refined.html for secondary cards.
 */
function SecondaryArtboardPreview({ thumbnail, variant }: { thumbnail?: string; variant: number }) {
  if (thumbnail) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img src={thumbnail} alt="" className="w-full h-full object-cover" />
    );
  }

  const mode = variant % 4;

  // 0: Mobile App Screen Preview
  if (mode === 0) {
    return (
      <div className="w-24 h-36 rounded-[12px] bg-[#181824] border border-[#3D3D4E]/70 flex flex-col justify-between p-2 shadow-md">
        <div className="flex items-center justify-between">
          <div className="h-1 w-4 rounded-full bg-[#3D3D4E]/70" />
          <div className="h-1 w-2 rounded-full bg-[#7BD0FF]/70" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="h-2 w-12 rounded-[4px] bg-[#E4E1EE]/70" />
          <div className="grid grid-cols-2 gap-1">
            <div className="h-7 rounded-[4px] bg-[#222232] border border-[#3D3D4E]/50" />
            <div className="h-7 rounded-[4px] bg-[#4F46E5]/40 border border-[#C3C0FF]/40" />
          </div>
          <div className="h-6 rounded-[4px] bg-[#11111A] border border-[#3D3D4E]/40" />
        </div>
        <div className="pt-1 border-t border-[#3D3D4E]/40 flex items-center justify-around">
          <span className="w-2 h-1 rounded-full bg-[#7BD0FF]/80" />
          <span className="w-2 h-1 rounded-full bg-[#3D3D4E]/60" />
          <span className="w-2 h-1 rounded-full bg-[#3D3D4E]/60" />
        </div>
      </div>
    );
  }

  // 1: Design System Specimen Sheet Preview
  if (mode === 1) {
    return (
      <div className="w-48 h-28 rounded-[12px] bg-[#181824] border border-[#3D3D4E]/70 flex flex-col justify-between p-2.5 shadow-md">
        <div className="flex items-center justify-between border-b border-[#3D3D4E]/40 pb-1.5">
          <div className="h-1.5 w-14 rounded-[4px] bg-[#E4E1EE]/70" />
          <div className="h-1.5 w-6 rounded-[4px] bg-[#3D3D4E]/60" />
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <div className="h-6 rounded-[4px] bg-[#4F46E5] border border-[#C3C0FF]/40" />
          <div className="h-6 rounded-[4px] bg-[#00678C] border border-[#7BD0FF]/40" />
          <div className="h-6 rounded-[4px] bg-[#712AE2] border border-[#D2BBFF]/40" />
          <div className="h-6 rounded-[4px] bg-[#2C2C40] border border-[#3D3D4E]/60" />
        </div>
        <div className="flex flex-col gap-1">
          <div className="h-1.5 w-24 rounded-[4px] bg-[#C7C4D8]/60" />
          <div className="h-1 w-16 rounded-[4px] bg-[#3D3D4E]/60" />
        </div>
      </div>
    );
  }

  // 2: Checkout Form Modal Preview
  if (mode === 2) {
    return (
      <div className="w-44 h-28 rounded-[12px] bg-[#181824] border border-[#3D3D4E]/70 flex flex-col justify-between p-2.5 shadow-md">
        <div className="flex items-center justify-between">
          <div className="h-1.5 w-16 rounded-[4px] bg-[#E4E1EE]/70" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#222232] border border-[#3D3D4E]/60" />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="h-4 rounded-[4px] bg-[#11111A] border border-[#3D3D4E]/60" />
          <div className="grid grid-cols-2 gap-1.5">
            <div className="h-4 rounded-[4px] bg-[#11111A] border border-[#3D3D4E]/60" />
            <div className="h-4 rounded-[4px] bg-[#11111A] border border-[#3D3D4E]/60" />
          </div>
        </div>
        <div className="flex items-center justify-end gap-1.5">
          <div className="h-4 w-10 rounded-[4px] bg-[#222232]" />
          <div className="h-4 w-14 rounded-[4px] bg-[#4F46E5] border border-[#C3C0FF]/40" />
        </div>
      </div>
    );
  }

  // 3: 3-Column Pricing Comparison Preview
  return (
    <div className="w-48 h-28 rounded-[12px] bg-[#11111A] border border-[#3D3D4E]/60 p-2 grid grid-cols-3 gap-1.5 items-stretch shadow-md">
      <div className="rounded-[4px] bg-[#181824] border border-[#3D3D4E]/50 p-1.5 flex flex-col justify-between">
        <div className="h-1 w-6 rounded-[4px] bg-[#3D3D4E]/70" />
        <div className="flex flex-col gap-1">
          <div className="h-1 w-8 rounded-[4px] bg-[#3D3D4E]/40" />
          <div className="h-1 w-6 rounded-[4px] bg-[#3D3D4E]/40" />
        </div>
        <div className="h-2.5 rounded-[4px] bg-[#222232]" />
      </div>
      <div className="rounded-[4px] bg-[#181824] border border-[#C3C0FF]/60 p-1.5 flex flex-col justify-between">
        <div className="h-1 w-7 rounded-[4px] bg-[#C3C0FF]/80" />
        <div className="flex flex-col gap-1">
          <div className="h-1 w-8 rounded-[4px] bg-[#C7C4D8]/50" />
          <div className="h-1 w-7 rounded-[4px] bg-[#C7C4D8]/40" />
        </div>
        <div className="h-2.5 rounded-[4px] bg-[#4F46E5]" />
      </div>
      <div className="rounded-[4px] bg-[#181824] border border-[#3D3D4E]/50 p-1.5 flex flex-col justify-between">
        <div className="h-1 w-6 rounded-[4px] bg-[#3D3D4E]/70" />
        <div className="flex flex-col gap-1">
          <div className="h-1 w-8 rounded-[4px] bg-[#3D3D4E]/40" />
          <div className="h-1 w-6 rounded-[4px] bg-[#3D3D4E]/40" />
        </div>
        <div className="h-2.5 rounded-[4px] bg-[#222232]" />
      </div>
    </div>
  );
}

const ProjectsList = () => {
  const { projects, createProject, isCreating } = useProjectCreation();
  const user = useAppSelector((state) => state.profile);
  const [searchQuery, setSearchQuery] = useDashboardSearchQuery();
  const [activeFilter, setActiveFilter] = useState<FilterType>("all");
  const [nowTick, setNowTick] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setNowTick((prev) => prev + 1);
    }, 15_000);
    return () => clearInterval(interval);
  }, []);

  const sortedProjects = useMemo(() => {
    return [...(projects as ProjectItem[])].sort((a, b) => {
      const timeA = new Date(a.lastModified || a.createdAt || 0).getTime();
      const timeB = new Date(b.lastModified || b.createdAt || 0).getTime();
      return timeB - timeA;
    });
  }, [projects]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const now = Date.now();
    const weekMs = 7 * 24 * 60 * 60 * 1000;

    return sortedProjects.filter((project) => {
      if (q && !(project.name || "").toLowerCase().includes(q)) return false;
      if (activeFilter === "recent") {
        const ts = new Date(project.lastModified || project.createdAt || 0).getTime();
        return !ts || now - ts <= weekMs;
      }
      return true;
    });
  }, [sortedProjects, searchQuery, activeFilter]);

  const featuredProject = filteredProjects[0] || null;
  const secondaryProjects = filteredProjects.slice(1, 5);
  const overflowProjects = filteredProjects.slice(5);

  return (
    <div className="drawply-landing refined-studio-bg min-h-screen flex flex-col text-[#E4E1EE] antialiased selection:bg-[#4F46E5] selection:text-white overflow-x-clip">
      <main className="relative z-10 flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-6 pt-[112px] sm:pt-[120px] pb-20">
        {/* Mobile Search Bar (Navbar shows centered search on sm+) */}
        <div className="sm:hidden mb-6">
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined text-[#918FA1] absolute left-3 pointer-events-none"
              style={{ fontSize: 16 }}
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search canvases..."
              aria-label="Search canvases"
              className="w-full pl-9 pr-9 py-2 rounded-full bg-[#11111A] border border-[#3D3D4E]/60 font-dp-body text-[14px] leading-[22px] text-[#E4E1EE] placeholder:text-[#918FA1] focus:outline-none focus:border-[#C3C0FF]/60"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 text-[#918FA1] hover:text-[#E4E1EE]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Minimal Welcome + Filter Strip */}
        <section
          aria-labelledby="dashboard-welcome"
          className="pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div className="flex flex-col gap-1.5">
            <h1
              id="dashboard-welcome"
              className="font-dp-headline text-[24px] leading-[30px] tracking-[-0.5px] md:text-[36px] md:leading-[44px] md:tracking-[-0.9px] font-semibold text-[#E4E1EE]"
            >
              Welcome back
            </h1>
            <p className="font-dp-body text-[14px] leading-[22px] text-[#C7C4D8] text-pretty max-w-lg">
              Never lose your momentum. Your design canvas, exactly how you left it.
            </p>
          </div>

          {/* Minimal Filter Toggle */}
          <div className="flex items-center">
            <div
              role="group"
              aria-label="Filter projects"
              className="inline-flex items-center p-1 rounded-full bg-[#11111A] border border-[#3D3D4E]/50"
            >
              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className={`px-3.5 py-1 rounded-full font-dp-label text-[12px] leading-[16px] tracking-[0.3px] font-medium transition-colors duration-[120ms] cursor-pointer ${
                  activeFilter === "all"
                    ? "bg-[#2C2C40] text-[#E4E1EE]"
                    : "text-[#C7C4D8] hover:text-[#E4E1EE]"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setActiveFilter("recent")}
                className={`px-3.5 py-1 rounded-full font-dp-label text-[12px] leading-[16px] tracking-[0.3px] font-medium transition-colors duration-[120ms] cursor-pointer ${
                  activeFilter === "recent"
                    ? "bg-[#2C2C40] text-[#E4E1EE]"
                    : "text-[#C7C4D8] hover:text-[#E4E1EE]"
                }`}
              >
                Recent
              </button>
            </div>
          </div>
        </section>

        {/* Empty / No Match States */}
        {projects.length === 0 ? (
          <div className="text-center py-20 px-6 rounded-[16px] border border-dashed border-[#3D3D4E]/60 bg-[#11111A]/50">
            <div className="w-11 h-11 mx-auto mb-4 rounded-[12px] bg-[#181824] border border-[#3D3D4E]/70 flex items-center justify-center">
              <Plus className="w-5 h-5 text-[#C3C0FF]" />
            </div>
            <h2 className="font-dp-title text-[16px] font-semibold text-[#E4E1EE] mb-1">No projects yet</h2>
            <p className="font-dp-body text-[14px] text-[#918FA1] mb-6">
              Create your first canvas project to get started.
            </p>
            <button
              type="button"
              onClick={() => createProject()}
              disabled={isCreating}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-[#E4E1EE] hover:bg-[#C3C0FF] text-[#050508] font-dp-label text-[14px] font-medium transition-colors duration-[120ms] cursor-pointer"
            >
              <span className="material-symbols-outlined" style={{ fontSize: 17 }} aria-hidden="true">
                edit_square
              </span>
              <span>{isCreating ? "Creating..." : "New Project"}</span>
            </button>
          </div>
        ) : !featuredProject ? (
          <div className="text-center py-16 px-6 rounded-[16px] border border-[#3D3D4E]/50 bg-[#11111A]/60">
            <p className="font-dp-title text-[16px] font-semibold text-[#E4E1EE]">No matching canvases</p>
            <p className="font-dp-body text-[14px] text-[#918FA1] mt-1">
              Try a different search term or reset your filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setActiveFilter("all");
              }}
              className="mt-4 px-4 py-1.5 rounded-full bg-[#222232] hover:bg-[#2C2C40] border border-[#3D3D4E]/70 font-dp-label text-[12px] text-[#E4E1EE] transition-colors cursor-pointer"
            >
              Show all canvases
            </button>
          </div>
        ) : (
          <section aria-label="Recent projects">
            {/* Balanced Asymmetric Bento Grid: 1 Featured Left + 2x2 Right */}
            <div id="projects-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Featured Recent Canvas (Left 6 columns) */}
              <article className="project-card lg:col-span-6 group flex flex-col gap-3">
                <Link
                  href={`/dashboard/${user?.name}/canvas?project=${featuredProject._id}`}
                  className="card-hover featured-surface relative flex-1 min-h-[320px] rounded-[16px] bg-[#050508] border border-[#3D3D4E]/60 hover:border-[#C3C0FF]/60 overflow-hidden flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] no-underline"
                >
                  {/* Single quiet status pill */}
                  <span className="absolute top-3 right-3 z-30 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#181824]/90 border border-[#3D3D4E]/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#7BD0FF]" aria-hidden="true" />
                    <span className="font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#E4E1EE]">
                      Recent
                    </span>
                  </span>

                  <FeaturedCanvasPreview thumbnail={featuredProject.thumbnail} />
                </Link>

                {/* Clean Metadata Row Outside Thumbnail */}
                <div className="px-0.5 flex items-center justify-between gap-4">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <h2 className="font-dp-title text-[16px] leading-[24px] tracking-[-0.2px] font-semibold text-[#E4E1EE] group-hover:text-[#C3C0FF] transition-colors duration-[120ms] truncate">
                      {featuredProject.name}
                    </h2>
                    <p
                      key={nowTick}
                      className="font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#918FA1] tabular-nums"
                      suppressHydrationWarning
                    >
                      {formatRelativeTime(featuredProject.lastModified || featuredProject.createdAt)} · Canvas
                    </p>
                  </div>
                  <Link
                    href={`/dashboard/${user?.name}/canvas?project=${featuredProject._id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#11111A] border border-[#3D3D4E]/50 hover:border-[#C3C0FF]/60 font-dp-label text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#C7C4D8] hover:text-[#E4E1EE] transition-colors duration-[120ms] no-underline shrink-0"
                  >
                    <span>Open</span>
                    <span className="material-symbols-outlined" style={{ fontSize: 14 }} aria-hidden="true">
                      arrow_outward
                    </span>
                  </Link>
                </div>
              </article>

              {/* Right 2x2 Grid (6 columns) */}
              <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
                {secondaryProjects.map((project, idx) => (
                  <article key={project._id} className="project-card group flex flex-col gap-2.5">
                    <Link
                      href={`/dashboard/${user?.name}/canvas?project=${project._id}`}
                      className="card-hover featured-surface relative aspect-[16/10] w-full rounded-[16px] bg-[#050508] border border-[#3D3D4E]/50 hover:border-[#C3C0FF]/60 overflow-hidden canvas-dot-grid-sm flex items-center justify-center p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] no-underline"
                    >
                      <SecondaryArtboardPreview
                        thumbnail={project.thumbnail}
                        variant={project.projectNumber !== undefined ? project.projectNumber : idx}
                      />
                    </Link>

                    <div className="px-0.5 flex items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <h2 className="font-dp-label text-[14px] leading-[20px] font-medium text-[#E4E1EE] group-hover:text-[#C3C0FF] transition-colors duration-[120ms] truncate">
                          {project.name}
                        </h2>
                        <p
                          key={nowTick}
                          className="font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#918FA1] tabular-nums"
                          suppressHydrationWarning
                        >
                          {formatRelativeTime(project.lastModified || project.createdAt)} · Canvas
                        </p>
                      </div>
                      <span
                        className="material-symbols-outlined text-[#918FA1] opacity-0 group-hover:opacity-100 group-hover:text-[#C3C0FF] transition-opacity duration-[120ms] shrink-0"
                        style={{ fontSize: 16 }}
                        aria-hidden="true"
                      >
                        arrow_outward
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </div>

            {/* Additional Projects Beyond Top 5 */}
            {overflowProjects.length > 0 && (
              <div className="mt-10 pt-8 border-t border-[#3D3D4E]/30 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
                {overflowProjects.map((project, idx) => (
                  <article key={project._id} className="project-card group flex flex-col gap-2.5">
                    <Link
                      href={`/dashboard/${user?.name}/canvas?project=${project._id}`}
                      className="card-hover featured-surface relative aspect-[16/10] w-full rounded-[16px] bg-[#050508] border border-[#3D3D4E]/50 hover:border-[#C3C0FF]/60 overflow-hidden canvas-dot-grid-sm flex items-center justify-center p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] no-underline"
                    >
                      <SecondaryArtboardPreview
                        thumbnail={project.thumbnail}
                        variant={project.projectNumber !== undefined ? project.projectNumber : idx + 4}
                      />
                    </Link>

                    <div className="px-0.5 flex items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <h2 className="font-dp-label text-[14px] leading-[20px] font-medium text-[#E4E1EE] group-hover:text-[#C3C0FF] transition-colors duration-[120ms] truncate">
                          {project.name}
                        </h2>
                        <p
                          key={nowTick}
                          className="font-dp-code text-[12px] leading-[16px] tracking-[0.3px] font-medium text-[#918FA1] tabular-nums"
                          suppressHydrationWarning
                        >
                          {formatRelativeTime(project.lastModified || project.createdAt)} · Canvas
                        </p>
                      </div>
                      <span
                        className="material-symbols-outlined text-[#918FA1] opacity-0 group-hover:opacity-100 group-hover:text-[#C3C0FF] transition-opacity duration-[120ms] shrink-0"
                        style={{ fontSize: 16 }}
                        aria-hidden="true"
                      >
                        arrow_outward
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};

export default ProjectsList;
