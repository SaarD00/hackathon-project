"use client"


import { Button } from '@/components/ui/button'
import { useCanvas } from '@/hooks/use-canvas'
import { cn } from '@/lib/utils'
import { Tool } from '@/redux/slice/shapes'
import { ArrowUpRight, Circle, Eraser, Hash, Minus, MousePointer2, Pencil, Square, Type } from 'lucide-react'
import React from 'react'

const tools: Array<{
  id: Tool
  icon: React.ReactNode
  label: string
  description: string
}> = [
    {
      id: 'select',
      icon: <MousePointer2 className="w-4 h-4" />,
      label: 'Select',
      description: 'Select and move shapes',
    },
    {
      id: 'frame',
      icon: <Hash className="w-4 h-4" />,
      label: 'Frame',
      description: 'Draw frame containers',
    },
    {
      id: 'rect',
      icon: <Square className="w-4 h-4" />,
      label: 'Rectangle',
      description: 'Draw rectangles',
    },
    {
      id: 'ellipse',
      icon: <Circle className="w-4 h-4" />,
      label: 'Ellipse',
      description: 'Draw ellipses or circles',
    },
    {
      id: 'freedraw',
      icon: <Pencil className="w-4 h-4" />,
      label: 'Draw',
      description: 'Freehand drawing and scribbling',
    },
    {
      id: 'arrow',
      icon: <ArrowUpRight className="w-4 h-4" />,
      label: 'Arrow',
      description: 'Draw pointing arrows',
    },
    {
      id: 'line',
      icon: <Minus className="w-4 h-4" />,
      label: 'Line',
      description: 'Draw straight lines',
    },
    {
      id: 'text',
      icon: <Type className="w-4 h-4" />,
      label: 'Text',
      description: 'Add text to the canvas',
    },
    {
      id: 'eraser',
      icon: <Eraser className="w-4 h-4" />,
      label: 'eraser',
      description: 'Erase elements from the canvas',
    }

  ]

const ToolBarShapes = () => {
  const { currentTool, selectTool } = useCanvas()
  return (
    <div className="relative flex flex-col items-center gap-1.5 rounded-full p-2 overflow-hidden backdrop-blur-2xl backdrop-saturate-[180%] bg-gradient-to-b from-[#17152E]/58 via-[#0F0E1D]/64 to-[#090813]/74 border border-[#A5B4FC]/22 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.88),0_0_38px_-14px_rgba(124,58,237,0.32),inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-1px_0_rgba(139,92,246,0.14),inset_0_0_26px_-14px_rgba(139,92,246,0.34)]">
      {/* Liquid-glass top specular edge highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-[#E0E7FF]/50 to-transparent"
      />
      {/* Subtle internal purple/indigo glass refraction */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
      >
        <div className="absolute -top-6 -left-6 w-20 h-28 rounded-full bg-[#8B5CF6]/[0.16] blur-2xl" />
        <div className="absolute -bottom-8 -right-6 w-20 h-28 rounded-full bg-[#6366F1]/[0.14] blur-2xl" />
      </div>

      {tools.map((tool) => (
        <Button
          key={tool.id}
          variant={'ghost'}
          size="lg"
          onClick={() => selectTool(tool.id)}
          className={cn(
            'relative z-10 cursor-pointer rounded-full w-10 h-10 p-0 flex items-center justify-center transition-all duration-200',
            currentTool === tool.id
              ? 'text-white bg-[#6366F1]/25 border border-[#A5B4FC]/38 shadow-[0_0_18px_-4px_rgba(124,58,237,0.65),inset_0_1px_0_rgba(255,255,255,0.25)] hover:bg-[#6366F1]/32 hover:text-white'
              : 'text-[#C7C4D8]/75 hover:text-white hover:bg-[#8B5CF6]/18 border border-transparent hover:border-[#A5B4FC]/18'
          )}
          title={`${tool.label} - ${tool.description}`}
        >
          {tool.icon}
        </Button>
      ))}
    </div>
  )
}

export default ToolBarShapes
