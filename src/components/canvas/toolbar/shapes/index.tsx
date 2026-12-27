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
    <div className="relative flex flex-col items-center gap-1.5 rounded-full p-2 overflow-hidden backdrop-blur-2xl backdrop-saturate-[160%] bg-gradient-to-b from-[#13131E]/74 via-[#0D0D16]/80 to-[#090910]/86 border border-white/[0.11] shadow-[0_20px_52px_-16px_rgba(0,0,0,0.88),0_0_24px_-14px_rgba(99,102,241,0.12),inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-1px_0_rgba(255,255,255,0.04)]">
      {/* Liquid-glass top specular edge highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
      />
      {/* Whisper-soft internal indigo glass refraction */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full overflow-hidden"
      >
        <div className="absolute -top-6 -left-6 w-20 h-28 rounded-full bg-[#8B5CF6]/[0.05] blur-2xl" />
        <div className="absolute -bottom-8 -right-6 w-20 h-28 rounded-full bg-[#6366F1]/[0.04] blur-2xl" />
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
              ? 'text-white bg-[#6366F1]/18 border border-[#C3C0FF]/28 shadow-[0_0_12px_-4px_rgba(99,102,241,0.35),inset_0_1px_0_rgba(255,255,255,0.18)] hover:bg-[#6366F1]/24 hover:text-white'
              : 'text-[#C7C4D8]/75 hover:text-white hover:bg-white/[0.08] border border-transparent hover:border-white/[0.1]'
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
