import { createSignal, onMount, onCleanup, Show } from "solid-js"
import { Audio } from "../../types"
// import Editor from "./Editor"   // <- your own Editor component, NOT @tiptap/core
import Svg from "./Svg"
import WaveSurfer from "wavesurfer.js"
import { Portal } from "solid-js/web"
import EditableTitle from "./EditableTitle"
import Editor from "./Editor"

const fmt = (s: number) =>
    isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00"

type AudioProps = Audio & {
    is_child?: boolean
}

export default (node: AudioProps) => {
    let container!: HTMLDivElement
    let ws: WaveSurfer | undefined
    let lastVolume = 1

    const [playing, setPlaying] = createSignal(false)
    const [time, setTime] = createSignal(0)
    const [duration, setDuration] = createSignal(0)
    const [volume, setVolume] = createSignal(1)

    const fileName = () => node.path.split(/[\\/]/).pop() ?? ""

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
        <div>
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

            <div class="flex flex-row p-2 space-x-2 min-w-0">
                <div class="flex items-center justify-center shrink-0">
                    <Svg width={40} height={40} classes="" icon_name={"audio"} />
                </div>
                <div class="flex flex-col flex-1 min-w-0">
                    <div class="text-lg font-extrabold truncate hover:whitespace-normal hover:overflow-visible hover:text-clip hover:wrap-anywhere">
                        <EditableTitle nodeId={node.id} title={node.title ?? node.path.split(/[\\/]/).pop() ?? ""} />
                    </div>
                    <div class="flex flex-row space-x-2">
                        <div class="down_audio underline cursor-pointer hover:text-primary transition-colors duration-200">
                            Download
                        </div>
                        <div
                            onClick={() => window.api.openFileDefault(node.path).catch((e) => console.error(e))}
                            class="open_audio underline cursor-pointer hover:text-primary transition-colors duration-200"
                        >
                            Open
                        </div>
                        <div>11 MB</div>
                    </div>
                </div>
            </div>

            <Show when={node.showDescription}>
                <Editor id={node.id} desc={node.description ?? ""} />
            </Show>
        </div>
    )
}