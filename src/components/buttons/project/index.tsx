"use client"

import { Button } from "@/components/ui/button"
import { useProjectCreation } from "@/hooks/use-project"
import { Loader2 } from "lucide-react"
import React from "react"

const CreateProject = () => {
  const { createProject, isCreating, canCreate } = useProjectCreation()
  return (
    <Button
      variant="default"
      onClick={() => createProject()}
      disabled={canCreate || isCreating}
      className="inline-flex items-center justify-center gap-2 h-auto px-4 py-2 rounded-full bg-[#E4E1EE] hover:bg-[#C3C0FF] text-[#050508] font-medium text-[14px] leading-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7BD0FF] transition-colors duration-[120ms] ease-out cursor-pointer border-0"
    >
      {isCreating ? (
        <Loader2 className="w-4 h-4 animate-spin text-[#1D00A5]" />
      ) : (
        <span className="material-symbols-outlined" style={{ fontSize: 17 }} aria-hidden="true">
          edit_square
        </span>
      )}
      <span>{isCreating ? "Creating..." : "New Project"}</span>
    </Button>
  )
}

export default CreateProject
