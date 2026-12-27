"use client"


import { useAutosaveProjectMutation } from '@/redux/api/project'
import { useAppSelector } from '@/redux/store'
import { CloudAlert, CloudCheck, CloudRain, Loader2 } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

const AutoSave = ({ compact = false }: { compact?: boolean }) => {
    const [saveStatus, setSaveStatus] = useState<
        'idle' | 'saving' | 'saved' | 'error'
    >('idle')

    const searchParams = useSearchParams()

    const projectId = searchParams.get('project')
    const user = useAppSelector((state) => state.profile)
    const shapesState = useAppSelector((state) => state.shapes)

    const [autosaveProject, { isLoading: isSaving }] = useAutosaveProjectMutation()
    const viewportState = useAppSelector((state) => state.viewport)

    const abortRef = useRef<AbortController | null>(null)
    const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const lastSavedRef = useRef<string>('')

    const isReady = Boolean(projectId && user?.id)

    // Strip undo/redo stacks and transient streaming fields before comparing or saving.
    const buildSavePayload = useCallback(() => {
        const rawEntities = (shapesState.shapes.entities ?? {}) as Record<string, Record<string, unknown> | undefined>
        const cleanEntities: Record<string, Record<string, unknown>> = {}

        for (const [id, entity] of Object.entries(rawEntities)) {
            if (!entity) continue
            if (entity.type === 'generatedui') {
                const {
                    isStreaming: _isStreaming,
                    streamCode: _streamCode,
                    streamStage: _streamStage,
                    streamModel: _streamModel,
                    streamThought: _streamThought,
                    ...persisted
                } = entity
                void _isStreaming
                void _streamCode
                void _streamStage
                void _streamModel
                void _streamThought
                cleanEntities[id] = persisted
            } else {
                cleanEntities[id] = entity
            }
        }

        return {
            shapes: {
                ids: shapesState.shapes.ids,
                entities: cleanEntities,
            },
            tool: shapesState.tool,
            selected: shapesState.selected,
            frameCounter: shapesState.frameCounter,
        }
    }, [shapesState.shapes, shapesState.tool, shapesState.selected, shapesState.frameCounter])

    const hasStreamingShape = Object.values(
        (shapesState.shapes.entities ?? {}) as Record<string, Record<string, unknown> | undefined>
    ).some((entity) => entity?.type === 'generatedui' && Boolean(entity.isStreaming))

    const performSave = useCallback(async (isManual = false) => {
        if (!isReady || !projectId || !user?.id) return

        const shapesPayload = buildSavePayload()
        const stateString = JSON.stringify({
            shapes: shapesPayload,
            viewport: viewportState,
        })

        if (!isManual && stateString === lastSavedRef.current) return

        if (debounceRef.current) {
            clearTimeout(debounceRef.current)
            debounceRef.current = null
        }

        if (abortRef.current) abortRef.current.abort()
        abortRef.current = new AbortController()
        setSaveStatus('saving')

        if (isManual) {
            toast.loading('Saving project...', { id: 'manual-save' })
        }

        try {
            await autosaveProject({
                projectId,
                // @ts-expect-error existing RTK Query mutation typing expects data wrapper
                userId: user.id,
                shapesData: shapesPayload,
                viewportData: {
                    scale: viewportState.scale,
                    translate: viewportState.translate,
                },
            }).unwrap()

            // Only advance lastSavedRef after Convex actually confirms persistence
            lastSavedRef.current = stateString
            setSaveStatus('saved')
            if (isManual) {
                toast.success('Project saved', { id: 'manual-save' })
            }
            setTimeout(() => setSaveStatus('idle'), 2000)
        } catch (err) {
            if ((err as Error).name === 'AbortError') return
            setSaveStatus('error')
            if (isManual) {
                const detail =
                    (err as { data?: { error?: string }; message?: string })?.data?.error ||
                    (err as Error)?.message ||
                    'Unknown error'
                toast.error(`Failed to save project: ${detail}`, { id: 'manual-save' })
            }
            setTimeout(() => setSaveStatus('idle'), 3000)
        }
    }, [isReady, projectId, user?.id, buildSavePayload, viewportState, autosaveProject])

    useEffect(() => {
        if (!isReady || hasStreamingShape) return
        const stateString = JSON.stringify({
            shapes: buildSavePayload(),
            viewport: viewportState,
        })

        if (stateString === lastSavedRef.current) return

        if (debounceRef.current) clearTimeout(debounceRef.current)

        debounceRef.current = setTimeout(() => {
            void performSave(false)
        }, 1000)

        return () => {
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [isReady, hasStreamingShape, buildSavePayload, viewportState, performSave])

    // Manual save shortcut: Ctrl+S / Cmd+S
    useEffect(() => {
        if (!isReady) return

        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
                e.preventDefault()
                void performSave(true)
            }
        }

        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [isReady, performSave])

    useEffect(() => {
        return () => {
            if (abortRef.current) abortRef.current.abort()
            if (debounceRef.current) clearTimeout(debounceRef.current)
        }
    }, [])

    if (!isReady) {
        return null
    }


    if (compact) {
        const isSavingNow = isSaving || saveStatus === 'saving'
        const dotClass = isSavingNow
            ? 'bg-[#C3C0FF] animate-pulse'
            : saveStatus === 'error'
                ? 'bg-[#FFB4AB]'
                : 'bg-[#7BD0FF] shadow-[0_0_8px_rgba(123,208,255,0.7)]'
        const title = isSavingNow
            ? 'Saving...'
            : saveStatus === 'error'
                ? 'Sync error · Click or Ctrl+S to retry'
                : 'Synced · Click or Ctrl+S to save'

        return (
            <button
                type="button"
                onClick={() => void performSave(true)}
                title={title}
                aria-label={title}
                className="inline-flex items-center justify-center p-1 -m-1 rounded-full cursor-pointer shrink-0 hover:bg-white/[0.08] transition-colors"
            >
                <span className={`inline-flex h-2 w-2 rounded-full ${dotClass}`} />
            </button>
        )
    }

    if (isSaving) {
        return (
            <div className='flex items-center'>
                <Loader2 className='w-4 h-4 animate-spin' />
            </div>
        )
    }






    switch (saveStatus) {
        case 'saved':
            return (
                <div className="flex items-center">
                    <CloudCheck className="" />
                </div>
            )
        case 'error':
            return (
                <div className="flex items-center">
                    <CloudAlert className="w-4 h-4" />
                </div>
            )
        default:
            return <div className='flex items-center'><CloudRain className='' /></div>
    }
}
export default AutoSave
