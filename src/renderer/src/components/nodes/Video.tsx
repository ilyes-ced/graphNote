import "@videojs/html/video/player"
import "@videojs/html/video/skin"
import '@videojs/html/ui/thumbnail';

import { Video } from "../../types"
import { Show, createSignal, onMount, createEffect, onCleanup } from "solid-js"
import Svg from "./Svg"
import Editor from "./Editor"
import EditableTitle from "./EditableTitle"


type VideoProps = Video & {
    is_child?: boolean
}

export default (node: VideoProps) => {
    const [localVid, setLocalVid] = createSignal<string | null>(null)
    const [poster, setPoster] = createSignal("");

    onMount(async () => {
        const videoFile = await window.api.getLocalVideo(node.path.split(/[\\/]/).pop())
        setLocalVid(videoFile)
    })

    createEffect(() => {
        const src = localVid();
        setPoster("");
        if (!src) return;

        const video = document.createElement("video");
        video.crossOrigin = "anonymous"; // must be set before src
        video.muted = true;
        video.preload = "auto";

        let times: number[] = [];

        video.onloadeddata = () => {
            video.onloadeddata = null;
            // try several points in the video
            times = [0.1, 0.25, 0.5, 0.75].map(p => p * video.duration);
            video.currentTime = times.shift()!;
        };

        video.onseeked = () => {
            const canvas = document.createElement("canvas");
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext("2d")!;
            ctx.drawImage(video, 0, 0);

            try {
                const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
                let sum = 0, count = 0;
                for (let i = 0; i < data.length; i += 400) {
                    sum += data[i] + data[i + 1] + data[i + 2];
                    count += 3;
                }

                // too dark: try the next point
                if (sum / count < 25 && times.length) {
                    video.currentTime = times.shift()!;
                    return;
                }

                setPoster(canvas.toDataURL("image/jpeg", 0.8));
            } catch (e) {
                console.warn("Can't read frame", e);
            }
        };

        video.src = src;

        onCleanup(() => {
            video.onloadeddata = video.onseeked = null;
            video.removeAttribute("src");
            video.load();
        });
    });

    const squareCorners = (el: HTMLElement) => {
        customElements.whenDefined("video-skin").then(() => {
            queueMicrotask(() => {
                const root = el.shadowRoot;
                if (!root) return;

                const style = document.createElement("style");
                style.textContent = `
                *, *::before, *::after {
                    border-radius: 0 !important;
                }
            `;
                root.appendChild(style);
            });
        });
    };

    return (
        <div class="flex flex-col  space-y-2">
            <video-player
                attr: poster={poster() || undefined}
                style={{
                    "--media-border-radius": "0rem",
                    "--media-color-primary": node.textColor ?? "var(--color-primary)"
                }}
            >
                <video-skin ref={squareCorners}>
                    <video src={localVid() ?? ""} id="videoPlayer" playsinline></video>
                    <Show when={poster()}>
                        <img slot="poster" src={poster()} alt="" />
                    </Show>
                </video-skin>
            </video-player>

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
