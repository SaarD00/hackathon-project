import { Shape } from '@/redux/slice/shapes'

interface SelectionOverlayProps {
  shape: Shape
  isSelected: boolean
  isHovered?: boolean
  isEraser?: boolean
  viewportScale?: number
}

const SHAPE_LABELS: Record<Shape['type'], string> = {
  frame: 'Frame',
  rect: 'Rectangle',
  ellipse: 'Ellipse',
  freedraw: 'Stroke',
  arrow: 'Arrow',
  line: 'Line',
  text: 'Text',
  generatedui: 'Generated UI',
}

export const SelectionOverlay = ({
  shape,
  isSelected,
  isHovered = false,
  isEraser = false,
  viewportScale = 1,
}: SelectionOverlayProps) => {
  if (!isSelected && !isHovered) return null

  // Get bounding box based on shape type
  const getBounds = () => {
    switch (shape.type) {
      case 'frame':
      case 'rect':
      case 'ellipse':
      case 'generatedui':
        return {
          x: shape.x,
          y: shape.y,
          w: shape.w,
          h: shape.h, // Use the shape's height which gets updated by the component
        }
      case 'freedraw':
        if (shape.points.length === 0) return { x: 0, y: 0, w: 0, h: 0 }
        const xs = shape.points.map((p) => p.x)
        const ys = shape.points.map((p) => p.y)
        const minX = Math.min(...xs)
        const maxX = Math.max(...xs)
        const minY = Math.min(...ys)
        const maxY = Math.max(...ys)
        return {
          x: minX - 5, // Padding for stroke
          y: minY - 5,
          w: maxX - minX + 10,
          h: maxY - minY + 10,
        }
      case 'arrow':
      case 'line':
        const lineMinX = Math.min(shape.startX, shape.endX)
        const lineMaxX = Math.max(shape.startX, shape.endX)
        const lineMinY = Math.min(shape.startY, shape.endY)
        const lineMaxY = Math.max(shape.startY, shape.endY)
        return {
          x: lineMinX - 5,
          y: lineMinY - 5,
          w: lineMaxX - lineMinX + 10,
          h: lineMaxY - lineMinY + 10,
        }
      case 'text':
        // Account for text padding (px-2 py-1 = 8px horizontal, 4px vertical)
        const textWidth = Math.max(
          shape.text.length * (shape.fontSize * 0.6),
          100
        ) // Min width for empty/short text
        const textHeight = shape.fontSize * 1.2
        const paddingX = 8 // px-2 = 8px padding
        const paddingY = 4 // py-1 = 4px padding
        return {
          x: shape.x - 2, // Small margin around the text box
          y: shape.y - 2,
          w: textWidth + paddingX + 4, // Include padding + margin
          h: textHeight + paddingY + 4,
        }
      default:
        return { x: 0, y: 0, w: 0, h: 0 }
    }
  }

  const rawBounds = getBounds()
  const bounds = {
    x: Number.isFinite(rawBounds.x) ? rawBounds.x : 0,
    y: Number.isFinite(rawBounds.y) ? rawBounds.y : 0,
    w: Number.isFinite(rawBounds.w) ? Math.max(1, rawBounds.w) : 100,
    h: Number.isFinite(rawBounds.h) ? Math.max(1, rawBounds.h) : 100,
    width: Number.isFinite(rawBounds.w) ? Math.max(1, rawBounds.w) : 100,
    height: Number.isFinite(rawBounds.h) ? Math.max(1, rawBounds.h) : 100,
  }

  // Only show resize handles for resizable shapes (exclude generatedui from resizing)
  const isResizable =
    shape.type === 'frame' ||
    shape.type === 'rect' ||
    shape.type === 'ellipse' ||
    shape.type === 'freedraw' ||
    shape.type === 'line' ||
    shape.type === 'arrow' ||
    shape.type === 'text'

  const handlePointerDown = (e: React.PointerEvent, corner: string) => {
    e.stopPropagation()
    // We'll handle the resize logic in the canvas hook
    ;(e.target as HTMLElement).setPointerCapture(e.pointerId)

    // Add data attributes to identify the resize operation
    const event = new CustomEvent('shape-resize-start', {
      detail: { shapeId: shape.id, corner, bounds },
    })
    window.dispatchEvent(event)
  }

  const handlePointerMove = (e: React.PointerEvent, corner: string) => {
    if ((e.target as HTMLElement).hasPointerCapture(e.pointerId)) {
      const event = new CustomEvent('shape-resize-move', {
        detail: {
          shapeId: shape.id,
          corner,
          clientX: e.clientX,
          clientY: e.clientY,
          altKey: e.altKey,
          bounds,
        },
      })
      window.dispatchEvent(event)
    }
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    ;(e.target as HTMLElement).releasePointerCapture(e.pointerId)
    const event = new CustomEvent('shape-resize-end', {
      detail: { shapeId: shape.id },
    })
    window.dispatchEvent(event)
  }

  const safeScale = Math.max(0.25, viewportScale)
  const invScale = 1 / safeScale
  const crispStrokePx = 1.5 * invScale

  const shapeRadius =
    shape.type === 'frame'
      ? '15px'
      : shape.type === 'generatedui'
        ? '17px'
        : shape.type === 'ellipse'
          ? '9999px'
          : shape.type === 'rect' && typeof shape.borderRadius === 'number'
            ? `${Math.max(4, shape.borderRadius + 2)}px`
            : '6px'

  // Figma / Stitch-style hover highlight (when hovered but not yet selected)
  if (!isSelected && isHovered) {
    const showHoverBadge = shape.type !== 'frame' && shape.type !== 'generatedui'
    const label = SHAPE_LABELS[shape.type]
    return (
      <div
        className="absolute pointer-events-none transition-[opacity,box-shadow] duration-100 ease-out"
        style={{
          left: bounds.x - 1,
          top: bounds.y - 1,
          width: bounds.w + 2,
          height: bounds.h + 2,
          borderRadius: shapeRadius,
          borderStyle: 'solid',
          borderWidth: `${crispStrokePx}px`,
          borderColor: isEraser
            ? 'rgba(251, 113, 133, 0.92)'
            : 'rgba(123, 208, 255, 0.88)',
          backgroundColor: isEraser
            ? 'rgba(244, 63, 94, 0.08)'
            : 'rgba(123, 208, 255, 0.045)',
          boxShadow: isEraser
            ? `0 0 ${16 * invScale}px -${2 * invScale}px rgba(244, 63, 94, 0.48)`
            : `0 0 ${18 * invScale}px -${3 * invScale}px rgba(99, 102, 241, 0.5), inset 0 0 0 ${0.5 * invScale}px rgba(224, 231, 255, 0.25)`,
        }}
      >
        {showHoverBadge && (
          <div
            className="absolute left-0 origin-bottom-left whitespace-nowrap rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.01em] shadow-md"
            style={{
              bottom: '100%',
              marginBottom: `${5 * invScale}px`,
              transform: `scale(${invScale})`,
              backgroundColor: isEraser
                ? 'rgba(159, 18, 57, 0.92)'
                : 'rgba(15, 16, 30, 0.92)',
              color: isEraser ? '#FFE4E6' : '#E0E7FF',
              border: isEraser
                ? '1px solid rgba(251, 113, 133, 0.5)'
                : '1px solid rgba(123, 208, 255, 0.45)',
            }}
          >
            {label}
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className="absolute pointer-events-none border border-[#818CF8]/80 bg-[#4F46E5]/[0.04]"
      style={{
        left: bounds.x - 2,
        top: bounds.y - 2,
        width: bounds.w + 4,
        height: bounds.h + 4,
        borderRadius: shapeRadius,
      }}
    >
      {isResizable && (
        <>
          <div
            className="absolute w-2.5 h-2.5 bg-[#E4E1EE] border border-[#6366F1] rounded-[3px] shadow-[0_0_8px_rgba(129,140,248,0.55)] cursor-nw-resize pointer-events-auto"
            style={{ top: -5, left: -5 }}
            onPointerDown={(e) => handlePointerDown(e, 'nw')}
            onPointerMove={(e) => handlePointerMove(e, 'nw')}
            onPointerUp={handlePointerUp}
          />
          <div
            className="absolute w-2.5 h-2.5 bg-[#E4E1EE] border border-[#6366F1] rounded-[3px] shadow-[0_0_8px_rgba(129,140,248,0.55)] cursor-ne-resize pointer-events-auto"
            style={{ top: -5, right: -5 }}
            onPointerDown={(e) => handlePointerDown(e, 'ne')}
            onPointerMove={(e) => handlePointerMove(e, 'ne')}
            onPointerUp={handlePointerUp}
          />
          <div
            className="absolute w-2.5 h-2.5 bg-[#E4E1EE] border border-[#6366F1] rounded-[3px] shadow-[0_0_8px_rgba(129,140,248,0.55)] cursor-sw-resize pointer-events-auto"
            style={{ bottom: -5, left: -5 }}
            onPointerDown={(e) => handlePointerDown(e, 'sw')}
            onPointerMove={(e) => handlePointerMove(e, 'sw')}
            onPointerUp={handlePointerUp}
          />
          <div
            className="absolute w-2.5 h-2.5 bg-[#E4E1EE] border border-[#6366F1] rounded-[3px] shadow-[0_0_8px_rgba(129,140,248,0.55)] cursor-se-resize pointer-events-auto"
            style={{ bottom: -5, right: -5 }}
            onPointerDown={(e) => handlePointerDown(e, 'se')}
            onPointerMove={(e) => handlePointerMove(e, 'se')}
            onPointerUp={handlePointerUp}
          />
        </>
      )}
      {!isResizable && (
        <>
          <div className="absolute w-2.5 h-2.5 bg-[#E4E1EE] border border-[#6366F1] rounded-[3px] shadow-[0_0_8px_rgba(129,140,248,0.55)] -top-[5px] -left-[5px]" />
          <div className="absolute w-2.5 h-2.5 bg-[#E4E1EE] border border-[#6366F1] rounded-[3px] shadow-[0_0_8px_rgba(129,140,248,0.55)] -top-[5px] -right-[5px]" />
          <div className="absolute w-2.5 h-2.5 bg-[#E4E1EE] border border-[#6366F1] rounded-[3px] shadow-[0_0_8px_rgba(129,140,248,0.55)] -bottom-[5px] -left-[5px]" />
          <div className="absolute w-2.5 h-2.5 bg-[#E4E1EE] border border-[#6366F1] rounded-[3px] shadow-[0_0_8px_rgba(129,140,248,0.55)] -bottom-[5px] -right-[5px]" />
        </>
      )}
    </div>
  )
}
