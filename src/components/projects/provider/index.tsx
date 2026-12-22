"use client"

import { loadProject } from '@/redux/slice/shapes';
import { restoreViewport } from '@/redux/slice/viewport';
import { useAppDispatch } from '@/redux/store'
import React, { useEffect } from 'react'

type ParsedProjectValue = {
    sketchesData?: Parameters<typeof loadProject>[0];
    viewportData?: Parameters<typeof restoreViewport>[0];
}

type Props = { children: React.ReactNode; initialProject: { _valueJSON?: unknown } | null }

const ProjectProvider = ({ children, initialProject }: Props) => {
    const dispatch = useAppDispatch()
    useEffect(() => {
        const projectData = initialProject?._valueJSON as ParsedProjectValue | undefined
        if (projectData?.sketchesData) {
            // Load the sketches data into the shapes Redux state
            dispatch(loadProject(projectData.sketchesData))

            // Restore viewport position if available
            if (projectData.viewportData) {
                dispatch(restoreViewport(projectData.viewportData))
            }
        }
    }, [dispatch, initialProject])

    return <>{children}</>
}

export default ProjectProvider