"use client"

import { Redo2, Undo2 } from 'lucide-react'
import React from 'react'
import { useAppDispatch, useAppSelector } from '@/redux/store'
import { undo, redo } from '@/redux/slice/shapes'

const History = () => {
    const dispatch = useAppDispatch()
    const canUndo = useAppSelector((state) => state.shapes.past.length > 0)
    const canRedo = useAppSelector((state) => state.shapes.future.length > 0)

    return (
        <div className='relative inline-flex h-11 items-center rounded-full px-1.5 overflow-hidden backdrop-blur-2xl backdrop-saturate-[180%] bg-gradient-to-b from-[#17152E]/58 via-[#0F0E1D]/64 to-[#090813]/74 border border-[#A5B4FC]/22 shadow-[0_20px_52px_-16px_rgba(0,0,0,0.85),0_0_34px_-14px_rgba(124,58,237,0.32),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(139,92,246,0.14),inset_0_0_24px_-14px_rgba(139,92,246,0.32)] text-[#C7C4D8]'>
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
                <div className="absolute -top-6 -left-4 w-16 h-14 rounded-full bg-[#8B5CF6]/[0.16] blur-xl" />
                <div className="absolute -bottom-6 -right-4 w-16 h-14 rounded-full bg-[#6366F1]/[0.14] blur-xl" />
            </div>

            <button
                type="button"
                aria-label="Undo"
                title="Undo"
                disabled={!canUndo}
                onClick={() => { if (canUndo) dispatch(undo()) }}
                className={`relative z-10 inline-grid h-8 w-8 place-items-center rounded-full border border-transparent transition-all duration-200 ${canUndo ? 'text-[#E4E1EE]/90 hover:text-white hover:bg-[#8B5CF6]/20 hover:border-[#A5B4FC]/22 cursor-pointer' : 'opacity-35 cursor-not-allowed'}`}
            >
                <Undo2 size={16} className='stroke-[1.85]' />
            </button>
            <span className='relative z-10 mx-1 h-4 w-px rounded bg-[#A5B4FC]/20' aria-hidden="true" />
            <button
                type="button"
                aria-label="Redo"
                title="Redo"
                disabled={!canRedo}
                onClick={() => { if (canRedo) dispatch(redo()) }}
                className={`relative z-10 inline-grid h-8 w-8 place-items-center rounded-full border border-transparent transition-all duration-200 ${canRedo ? 'text-[#E4E1EE]/90 hover:text-white hover:bg-[#8B5CF6]/20 hover:border-[#A5B4FC]/22 cursor-pointer' : 'opacity-35 cursor-not-allowed'}`}
            >
                <Redo2 size={16} className='stroke-[1.85]' />
            </button>
        </div>
    )
}

export default History
