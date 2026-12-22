import DesignSystemView from "@/components/style/design-system-view"
import { MoodBoardImagesQuery, StyleGuideQuery } from "@/convex/query.config"
import { MoodBoardImage } from "@/hooks/use-styles"
import { StyleGuide } from "@/redux/api/style-guide"
import React from "react"

type Props = {
    searchParams: Promise<{
        project?: string
    }>
}

const DesignSystemPage = async ({ searchParams }: Props) => {
    const projectId = (await searchParams).project || ""

    let colorGuide: Record<string, { title?: string; swatches?: Array<{ name: string; hexColor: string; description?: string }> }> | null = null
    let typographyGuide: Array<{
        title?: string
        styles?: Array<{
            name: string
            fontFamily?: string
            fontSize?: string
            fontWeight?: string | number
            lineHeight?: string | number
            letterSpacing?: string
            description?: string
        }>
    }> | null = null
    let guideImages: MoodBoardImage[] = []

    if (projectId) {
        try {
            const existingStyleGuide = await StyleGuideQuery(projectId)
            const style = existingStyleGuide.styleGuide?._valueJSON as unknown as (StyleGuide & { typography?: typeof typographyGuide }) | null
            colorGuide = (style?.colorSections as unknown as typeof colorGuide) ?? null
            typographyGuide = style?.typography ?? null
        } catch {
            // Fall back cleanly to Drawply's default system tokens
        }

        try {
            const existingMoodBoardImages = await MoodBoardImagesQuery(projectId)
            guideImages = (existingMoodBoardImages.moodBoardImages?._valueJSON as unknown as MoodBoardImage[]) ?? []
        } catch {
            guideImages = []
        }
    }

    return (
        <DesignSystemView
            colorGuide={colorGuide}
            typographyGuide={typographyGuide}
            guideImages={guideImages}
        />
    )
}

export default DesignSystemPage
