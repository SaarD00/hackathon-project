import InfiniteCanvas from '@/components/canvas'
import ProjectProvider from '@/components/projects/provider'
import { MoodBoardImagesQuery, ProjectQuery, StyleGuideQuery } from '@/convex/query.config'
import { MoodBoardImage } from '@/hooks/use-styles'
import ToolBar from '@/components/canvas/toolbar'
import PromptWindow from '@/components/canvas/prompt-window'
import ChatHistory from '@/components/canvas/chat-history'
import React from 'react'

interface CanvasProps {
    searchParams: Promise<{ project?: string }>

}

const Page = async ({ searchParams }: CanvasProps) => {
    const params = await searchParams
    const projectId = params.project || ""

    const existingStyleGuide = await StyleGuideQuery(projectId)

    type ToolBarProps = React.ComponentProps<typeof ToolBar>
    const style = existingStyleGuide.styleGuide._valueJSON as {
        colorSections?: ToolBarProps["colorGuide"]
        typography?: ToolBarProps["typoGraphyGuide"]
        typographySections?: ToolBarProps["typoGraphyGuide"]
    } | null

    const colorGuide = style?.colorSections
    const typoGraphyGuide = style?.typography ?? style?.typographySections
    console.log(typoGraphyGuide)
    const existingMoodBoardImages = await MoodBoardImagesQuery(projectId)

    const guideImages = existingMoodBoardImages.moodBoardImages._valueJSON as unknown as MoodBoardImage[]
    if (!projectId) {
        return (
            <div className='w-full h-screen flex items-center justify-center'>
                <h2>No Project Selected</h2>

            </div>
        )
    }
    const { projects } = await ProjectQuery(projectId)

    return (
        <ProjectProvider initialProject={projects}>
            <InfiniteCanvas />
            <ToolBar colorGuide={colorGuide} typoGraphyGuide={typoGraphyGuide} guideImages={guideImages} />
            <ChatHistory />
            <PromptWindow />
        </ProjectProvider>
    )
}

export default Page
