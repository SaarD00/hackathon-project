"use client"

import { fetchProjectsSuccess } from "@/redux/slice/projects"
import { useAppDispatch } from "@/redux/store"
import React, { useEffect } from "react"

type Props = {
    children?: React.ReactNode,
    initialProjects: { _valueJSON?: unknown } | null
}

const ProjectsProvider = ({ children, initialProjects }: Props) => {
    const dispatch = useAppDispatch()

    useEffect(() => {
        const raw = initialProjects?._valueJSON as Parameters<typeof fetchProjectsSuccess>[0]["projects"] | undefined
        if (Array.isArray(raw)) {
            dispatch(
                fetchProjectsSuccess({
                    projects: raw,
                    total: raw.length,
                })
            )
        }

    }, [dispatch, initialProjects])
    return <div>
        {children}
    </div>
}

export default ProjectsProvider