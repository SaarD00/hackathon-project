"use client"
import { Button } from '@/components/ui/button'
import { useCanvas } from '@/hooks/use-canvas'
import { setScale } from '@/redux/slice/viewport'
import { ZoomIn, ZoomOut } from 'lucide-react'
import React from 'react'
import { useDispatch } from 'react-redux'

const Zoom = () => {
    const dispatch = useDispatch()
    // TODO: zoom in zoom out infinity canvas functionality
    const { viewport } = useCanvas()

    // const { viewport, dispatch } = useCanvas()
    const handleZoomOut = () => {
        const newScale = Math.max(viewport.scale / 1.2, viewport.minScale)
        dispatch(setScale({ scale: newScale }))
    }
    const handleZoomIn = () => {
        const newScale = Math.min(viewport.scale * 1.2, viewport.maxScale)
        dispatch(setScale({ scale: newScale }))
    }
    return (
        <div className="relative flex h-11 items-center gap-0.5 rounded-full px-1.5 overflow-hidden backdrop-blur-2xl backdrop-saturate-[180%] bg-gradient-to-b from-[#17152E]/58 via-[#0F0E1D]/64 to-[#090813]/74 border border-[#A5B4FC]/22 shadow-[0_20px_52px_-16px_rgba(0,0,0,0.85),0_0_34px_-14px_rgba(124,58,237,0.32),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(139,92,246,0.14),inset_0_0_24px_-14px_rgba(139,92,246,0.32)]">
            {/* Liquid-glass top specular edge highlight */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/45 to-transparent"
            />
            {/* Subtle internal purple/indigo glass refraction */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
            >
                <div className="absolute -top-6 -left-4 w-20 h-14 rounded-full bg-[#8B5CF6]/[0.16] blur-xl" />
                <div className="absolute -bottom-6 -right-4 w-20 h-14 rounded-full bg-[#6366F1]/[0.14] blur-xl" />
            </div>

            <Button
                variant="ghost"
                size="lg"
                onClick={handleZoomOut}
                className="relative z-10 w-8 h-8 p-0 rounded-full cursor-pointer text-[#C7C4D8]/85 hover:text-white hover:bg-[#8B5CF6]/20 border border-transparent hover:border-[#A5B4FC]/22 transition-all duration-200"
                title="Zoom Out"
                aria-label="Zoom Out"
            >
                <ZoomOut className="w-[15px] h-[15px]" />
            </Button>
            <div className='relative z-10 min-w-[46px] text-center select-none'>
                <span className='text-[12.5px] font-mono font-medium tabular-nums leading-none text-[#F2F1FA]/90'>{Math.round(viewport.scale * 100)}%</span>
            </div>
            <Button
                variant="ghost"
                size="lg"
                onClick={handleZoomIn}
                className="relative z-10 w-8 h-8 p-0 rounded-full cursor-pointer text-[#C7C4D8]/85 hover:text-white hover:bg-[#8B5CF6]/20 border border-transparent hover:border-[#A5B4FC]/22 transition-all duration-200"
                title="Zoom In"
                aria-label="Zoom In"
            >
                <ZoomIn className="w-[15px] h-[15px]" />
            </Button>
        </div>
    )
}

export default Zoom
