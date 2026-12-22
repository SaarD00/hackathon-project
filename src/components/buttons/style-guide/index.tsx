"use client"

import { Button } from '@/components/ui/button'
import { MoodBoardImage, useStyleGuide } from '@/hooks/use-styles'
import { Loader2, Sparkles } from 'lucide-react'
import React from 'react'
type Props = {
  images: MoodBoardImage[],
  fileInputRef: React.RefObject<HTMLInputElement | null>
  projectId: string
}

const StyleGuideButton = ({ images, fileInputRef, projectId }: Props) => {
  const { handleGenerateStyleGuide, isGenerating } = useStyleGuide(
    projectId,
    images,
    fileInputRef
  )
  return (
    <div className='flex justify-center'>
      <Button
        className="rounded-full"
        onClick={handleGenerateStyleGuide}
        disabled={isGenerating || images.some((img) => img.uploading)}
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Analyzing Images...
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 mr-2" />
            Generate with AI
          </>
        )}
      </Button>
    </div>
  )
}

export default StyleGuideButton
