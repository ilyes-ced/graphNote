import { For, Match, Show, Switch, createEffect, createResource, createSignal, onCleanup, onMount } from "solid-js"
import { Portal } from "solid-js/web"
import { AiOutlineClose } from "solid-icons/ai"
import { setStore, store } from "../../shared/store"
import { findNodeById } from "../../shared/update"
import { Editor, Toolbar } from "../ui/Editor"
import { VsLayoutActivitybarRight, VsLayoutPanel } from 'solid-icons/vs'
import "@videojs/html/video/player"
import "@videojs/html/video/skin"

import * as pdfjsLib from "pdfjs-dist"
import PdfReader from "./PdfReader"
import { NodeType } from "../../types"
import Url from "../nodes/Url"
import WaveSurfer from "wavesurfer.js"
import Svg from "../nodes/Svg"
import Table from "../nodes/Table"
import TierList from "../nodes/TierList"
import Mermaid from "../nodes/Mermaid"
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.mjs", import.meta.url).toString()

const NodeEditor = (props: { node: any, desc?: boolean }) => {
    let editorRef!: HTMLDivElement
    const [editable] = createSignal(true)

    // created once per mounted node; the ref exists by the time tiptap mounts
    const editor = Editor(props.node, () => editorRef, editable, undefined, props.desc)

    onCleanup(() => editor()?.destroy())

    return (
        <>
            <div class="p-2 border-b" style={{ "border-color": store.userConfig.homeBoardStyle.gridColor }}>
                <Toolbar node={props.node} editor={editor} />
            </div>
            <div class="flex-1 min-h-0 overflow-auto p-2">
                <div ref={editorRef} class="min-h-full" />
            </div>
        </>
    )
}


export default () => {
    const [leftPct, setLeftPct] = createSignal(70)
    const [textPanel, setTextPanel] = createSignal<"right" | "bottom">("right")
    const [localVid, setLocalVid] = createSignal<string | null>(null)
    let container!: HTMLDivElement

    onMount(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setStore("nodeViewerNodeId", "")
        }
        window.addEventListener("keydown", handleKeyDown)
        onCleanup(() => window.removeEventListener("keydown", handleKeyDown))
    })

    const startDrag = (e: PointerEvent) => {
        e.preventDefault()
        document.body.style.userSelect = "none"
        document.body.style.cursor = textPanel() === "right" ? "col-resize" : "row-resize"

        const move = (ev: PointerEvent) => {
            const rect = container.getBoundingClientRect()
            const pct = textPanel() === "right"
                ? ((ev.clientX - rect.left) / rect.width) * 100
                : ((ev.clientY - rect.top) / rect.height) * 100
            setLeftPct(Math.min(85, Math.max(15, pct)))
        }
        const stop = () => {
            document.body.style.userSelect = ""
            document.body.style.cursor = ""
            window.removeEventListener("pointermove", move)
            window.removeEventListener("pointerup", stop)
        }
        window.addEventListener("pointermove", move)
        window.addEventListener("pointerup", stop)
    }



    /*
    description nodes:
        NodeType.Table,
        NodeType.Url,
        NodeType.TierList,
        NodeType.Document,
        NodeType.Video,
        NodeType.Audio,
        NodeType.Color,
        NodeType.Image,
        NodeType.Mermaid,
    */



    const isRow = () => textPanel() === "right"

    return (
        <Show when={store.nodeViewerNodeId} keyed>
            {(id) => {
                const node = findNodeById(id)
                if (!node) return null

                const VideoView = (props: { path: string; textColor?: string }) => {
                    const [src, setSrc] = createSignal<string | null>(null)

                    onMount(async () => {
                        const file = await window.api.getLocalVideo(props.path.split(/[\\/]/).pop()!)
                        setSrc(file)
                    })

                    return (
                        <video-player style={{ "--media-border-radius": "0rem", "--media-color-primary": props.textColor ?? "var(--color-primary)" }}>
                            <video-skin>
                                <video src={src() ?? ""} id="videoPlayer" />
                            </video-skin>
                        </video-player>
                    )
                }


                const AudioView = (props: { path: string; textColor?: string }) => {
                    let container!: HTMLDivElement
                    let ws: WaveSurfer | undefined
                    let lastVolume = 1

                    const [playing, setPlaying] = createSignal(false)
                    const [time, setTime] = createSignal(0)
                    const [duration, setDuration] = createSignal(0)
                    const [volume, setVolume] = createSignal(1)

                    const fileName = () => props.path.split(/[\\/]/).pop() ?? ""

                    onMount(async () => {
                        const url = await window.api.getLocalAudio(fileName())

                        ws = WaveSurfer.create({
                            container,
                            url,
                            height: 48,
                            barWidth: 2,
                            barGap: 1,
                            barRadius: 2,
                            cursorWidth: 0,
                            waveColor: node.textColor,
                            progressColor: getComputedStyle(document.documentElement).getPropertyValue("--color-primary").trim(),
                        })

                        ws.on("play", () => setPlaying(true))
                        ws.on("pause", () => setPlaying(false))
                        ws.on("finish", () => setPlaying(false))
                        ws.on("timeupdate", (t) => setTime(t))
                        ws.on("ready", (d) => setDuration(d))
                        ws.on("error", (e) => console.error("wavesurfer error:", e))
                    })

                    onCleanup(() => {
                        ws?.destroy()
                        ws = undefined
                    })
                    const fmt = (s: number) =>
                        isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00"
                    const VolumeIcon = (props: { level: number }) => (
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                            stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
                            {props.level === 0 ? (
                                <>
                                    <line x1="23" y1="9" x2="17" y2="15" />
                                    <line x1="17" y1="9" x2="23" y2="15" />
                                </>
                            ) : (
                                <>
                                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                                    {props.level > 0.5 && <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />}
                                </>
                            )}
                        </svg>
                    )
                    return (
                        <div
                            id="audioPlayer"
                            class="flex items-center gap-2 p-2"
                            onPointerDown={(e) => e.stopPropagation()}
                        >
                            <button class="cursor-pointer" onClick={() => ws?.playPause()}>
                                {playing() ? <Svg width={40} height={40} bgColor={node.textColor} icon_name={"pause"} />
                                    : <Svg width={40} height={40} bgColor={node.textColor} icon_name={"play"} />
                                }
                            </button>

                            <span class="text-xs tabular-nums">{fmt(time())}</span>
                            <div ref={container} class="flex-1 min-w-0 cursor-pointer" />
                            <span class="text-xs tabular-nums">{fmt(duration())}</span>


                            <div class="relative group">
                                <button
                                    onClick={() => {
                                        // click to mute / restore
                                        const next = volume() === 0 ? (lastVolume || 1) : 0
                                        if (next === 0) lastVolume = volume()
                                        ws?.setVolume(next)
                                        setVolume(next)
                                    }}
                                >
                                    <VolumeIcon level={volume()} />
                                </button>

                                {/* pb-2 (not a margin) keeps the hover area continuous between icon and popup */}
                                <Portal>
                                    <div class="absolute bottom-full left-1/2 -translate-x-1/2 hidden group-hover:flex group-focus-within:flex pb-2 bg-red-500 border z-10000000">
                                        <div class="p-2 rounded bg-base-200 shadow">
                                            <input
                                                type="range"
                                                class="h-20 w-4 [writing-mode:vertical-lr] [direction:rtl]"
                                                min="0"
                                                max="1"
                                                step="0.01"
                                                value={volume()}
                                                onInput={(e) => {
                                                    const v = +e.currentTarget.value
                                                    ws?.setVolume(v)
                                                    setVolume(v)
                                                }}
                                            />
                                        </div>
                                    </div>
                                </Portal>
                            </div>
                        </div>
                    )
                }


                return (
                    <Portal>
                        <div
                            id="reader"
                            class="z-10000 absolute top-0 left-0 size-full"
                            style={{ background: store.userConfig.homeBoardStyle.bgColor ?? "var(--color-background)" }}
                        >
                            <Switch fallback={<div>Not Found</div>}>
                                <Match when={[NodeType.Url, NodeType.Document, NodeType.Video, NodeType.Audio, NodeType.Table, NodeType.TierList, NodeType.Image, NodeType.Mermaid].includes(node.type)}>

                                    <div class="h-screen w-screen flex flex-col overflow-hidden">
                                        <div ref={container} class="flex flex-1 min-h-0" classList={{ "flex-col": !isRow(), "flex-row": isRow() }}>
                                            <aside class="h-full overflow-hidden p-2" style={isRow() ? { width: `${leftPct()}%` } : { height: `${leftPct()}%` }}>
                                                <Switch fallback={<div>Not Found</div>}>
                                                    <Match when={node.type === NodeType.Url}>
                                                        here we put the the same stuff in the Url.tsx
                                                        <Url {...node} />
                                                    </Match>

                                                    <Match when={node.type === NodeType.Document}>
                                                        <PdfReader nodePath={node.path ?? ""} />
                                                    </Match>

                                                    <Match when={node.type === NodeType.Video}>
                                                        <VideoView path={node.path} textColor={node.textColor} />
                                                    </Match>

                                                    <Match when={node.type === NodeType.Audio}>
                                                        <AudioView path={node.path} textColor={node.textColor} />
                                                    </Match>

                                                    <Match when={node.type === NodeType.Table}>
                                                        <Table {...node} />
                                                    </Match>

                                                    <Match when={node.type === NodeType.TierList}>
                                                        <TierList {...node} />
                                                    </Match>

                                                    <Match when={node.type === NodeType.Image}>
                                                        <Image {...node} />
                                                    </Match>

                                                    <Match when={node.type === NodeType.Mermaid}>
                                                        <Mermaid {...node} />
                                                    </Match>
                                                </Switch>
                                            </aside>

                                            <div
                                                onPointerDown={startDrag}
                                                class="border-4 shrink-0 hover:bg-primary active:bg-chart-3 transition-colors" classList={{ "cursor-col-resize": isRow(), "cursor-row-resize": !isRow() }} style={{ "border-color": store.userConfig.homeBoardStyle.gridColor }}
                                            />

                                            <aside class="h-full flex-1 min-w-0 flex flex-col">
                                                <div class="flex justify-between p-2 border-b-2 shrink-0" style={{ "border-color": store.userConfig.homeBoardStyle.gridColor }}>
                                                    <div>title here(name of the pdf file if applied)</div>
                                                    <div class="flex">
                                                        <div
                                                            onClick={() => setTextPanel(isRow() ? "bottom" : "right")}
                                                            class="flex items-center justify-center aspect-square transition-colors hover:bg-primary/50 hover:border border-primary cursor-pointer"
                                                        >
                                                            <Switch fallback={<div>Not Found</div>}>
                                                                <Match when={isRow()}>
                                                                    <VsLayoutPanel />
                                                                </Match>
                                                                <Match when={!isRow()}>
                                                                    <VsLayoutActivitybarRight />
                                                                </Match>
                                                            </Switch>

                                                        </div>
                                                        <div
                                                            onClick={() => setStore("nodeViewerNodeId", "")}
                                                            class="flex items-center justify-center aspect-square transition-colors hover:bg-primary/50 hover:border border-primary cursor-pointer"
                                                        >
                                                            <AiOutlineClose />
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* keyed on the id: rebuilt only when a different note is opened */}
                                                <Show when={store.nodeViewerNodeId} keyed>
                                                    {(id) => {
                                                        const node = findNodeById(id)
                                                        return node ? <NodeEditor node={node} desc={true} /> : null
                                                    }}
                                                </Show>
                                            </aside>
                                        </div>
                                    </div>
                                </Match>

                                <Match when={node.type === NodeType.Note}>
                                    <div class="h-full flex-1 min-w-0 flex flex-col">
                                        <div class="flex justify-between p-2 border-b-2 shrink-0" style={{ "border-color": store.userConfig.homeBoardStyle.gridColor }}>
                                            <div>title here(name of the pdf file if applied)</div>
                                            <div
                                                onClick={() => setStore("nodeViewerNodeId", "")}
                                                class="flex items-center justify-center aspect-square transition-colors hover:bg-primary/50 hover:border border-primary cursor-pointer"
                                            >
                                                <AiOutlineClose />
                                            </div>
                                        </div>

                                        {/* keyed on the id: rebuilt only when a different note is opened */}
                                        <Show when={store.nodeViewerNodeId} keyed>
                                            {(id) => {
                                                const node = findNodeById(id)
                                                return node ? <NodeEditor node={node} /> : null
                                            }}
                                        </Show>
                                    </div>
                                </Match>
                            </Switch>
                        </div>
                    </Portal>
                )
            }}
        </Show >
    )
}