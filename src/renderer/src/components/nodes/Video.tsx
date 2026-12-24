import "@videojs/html/video/player"
import "@videojs/html/video/skin"
import { Video } from "../../types"
import { Show, createSignal, onMount } from "solid-js"
import Svg from "./Svg"
import Editor from "./Editor"
import EditableTitle from "./EditableTitle"


type VideoProps = Video & {
    is_child?: boolean
}

export default (node: VideoProps) => {
    let videoRef!: any
    const [localVid, setLocalVid] = createSignal<string | null>(null)

    onMount(async () => {
        const videoFile = await window.api.getLocalVideo(node.path.split(/[\\/]/).pop())
        setLocalVid(videoFile)
    })

    return (
        <div class="flex flex-col  space-y-2">
            <div>
                <video-player
                    style={{
                        "--media-border-radius": "0rem",
                        "--media-color-primary": node.textColor ?? "var(--color-primary)"
                    }}
                >
                    <video-skin>
                        <video src={localVid() ?? ""} ref={videoRef} id="videoPlayer"></video>
                    </video-skin>
                </video-player>
            </div>

            <div class="flex flex-row p-2 space-x-2 min-w-0">
                <div class="flex items-center justify-center shrink-0">
                    <Svg width={40} height={40} classes="" icon_name={"vid"} />
                </div>
                <div class="flex flex-col flex-1 min-w-0">
                    <div class="text-lg font-extrabold truncate hover:whitespace-normal hover:overflow-visible hover:text-clip hover:wrap-anywhere">
                        <EditableTitle nodeId={node.id} title={node.title ?? node.path.split(/[\\/]/).pop() ?? ""} />
                    </div>
                    <div class="flex flex-row space-x-2">
                        <div class="down_vid underline cursor-pointer hover:text-primary transition-colors duration-200">Download</div>
                        <div
                            //onClick={() => setStore("pdfFile", node.path)}
                            onClick={() => window.api.openFileDefault(node.path).catch((e) => console.error(e))}
                            class="open_vid underline cursor-pointer hover:text-primary transition-colors duration-200"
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
