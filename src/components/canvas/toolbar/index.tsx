import React from 'react'
import History from './history'
import Zoom from './zoom'
import ToolBarShapes from './shapes'
import StyleGuideMenu from './style-guide-menu'
import { CircleHelp } from 'lucide-react'
import { Button } from '@/components/ui/button'

type Props = React.ComponentProps<typeof StyleGuideMenu>

const ToolBar = ({ colorGuide, typoGraphyGuide, guideImages }: Props) => {
    return (
        <div className='pointer-events-none  fixed inset-0 z-40'>
            {/* Left vertical toolbar */}
            <div className='absolute left-5  top-1/2 -translate-y-1/2 pointer-events-auto'>
                <ToolBarShapes />
            </div>

            {/* Bottom left Style Guide Menu */}
            <div className='absolute bottom-5 left-5 pointer-events-auto'>
                <StyleGuideMenu colorGuide={colorGuide} typoGraphyGuide={typoGraphyGuide} guideImages={guideImages} />
            </div>

            {/* Bottom right history and zoom */}
            <div className='absolute bottom-5 right-5 flex items-center gap-2.5 sm:gap-3 pointer-events-auto'>
                <History />
                <Zoom />
                <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Help"
                    title="Help"
                    className="relative overflow-hidden w-11 h-11 rounded-full backdrop-blur-2xl backdrop-saturate-[160%] bg-gradient-to-b from-[#13131E]/74 via-[#0D0D16]/80 to-[#090910]/86 border border-white/[0.11] shadow-[0_18px_48px_-16px_rgba(0,0,0,0.88),0_0_24px_-14px_rgba(99,102,241,0.12),inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-1px_0_rgba(255,255,255,0.04)] text-[#C7C4D8]/85 hover:text-white hover:border-white/[0.2] hover:bg-white/[0.08] transition-all duration-200 cursor-pointer"
                >
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-2 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
                    />
                    <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-3 -left-3 w-8 h-8 rounded-full bg-[#8B5CF6]/[0.06] blur-lg"
                    />
                    <CircleHelp className="relative z-10 w-[18px] h-[18px]" />
                </Button>
            </div>
        </div>
    )
}

export default ToolBar
