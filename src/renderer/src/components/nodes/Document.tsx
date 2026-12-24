import { Show, onMount } from "solid-js"
import { Document } from "../../types"
import Svg from "./Svg"
import * as pdfjsLib from "pdfjs-dist"
import { store } from "../../shared/store"
import Editor from "./Editor"
import EditableTitle from "./EditableTitle"

type DocumentProps = Document & {
	is_child?: boolean
}

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.mjs", import.meta.url).toString()

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
	const arrayBuffer = new ArrayBuffer(buffer.length)
	const view = new Uint8Array(arrayBuffer)
	for (let i = 0; i < buffer.length; ++i) {
		view[i] = buffer[i]
	}
	return arrayBuffer
}

export default (node: DocumentProps) => {
	onMount(async () => {
		renderPdf()
	})

	async function renderPdf() {
		const DocBuffer: ArrayBuffer = toArrayBuffer(await window.api.readImage(node.path))
		if (!DocBuffer) return
		const pdf = await pdfjsLib.getDocument(DocBuffer).promise
		const pageNumber = 1
		const page = await pdf.getPage(pageNumber)
		const scale = store.userConfig.pdfScale
		const viewport = page.getViewport({ scale })
		const canvas = document.getElementById(`pdfContainer_${node.id}`)
		if (!canvas) return
		if (!(canvas instanceof HTMLCanvasElement)) return
		const context = canvas.getContext("2d")
		canvas.height = viewport.height
		canvas.width = viewport.width
		const renderContext = {
			canvasContext: context,
			viewport
		}
		//@ts-ignore
		page.render(renderContext)
	}

	return (
		<div class="flex flex-col space-y-2 w-full min-w-0">
			<div class="flex items-center justify-center">
				<canvas class="w-full" id={`pdfContainer_${node.id}`}></canvas>
			</div>
			<div class="flex flex-row p-2 space-x-2 min-w-0">
				<div class="flex items-center justify-center shrink-0">
					<Svg width={40} height={40} classes="" icon_name={"pdf"} />
				</div>
				<div class="flex flex-col flex-1 min-w-0">
					<div class="text-lg font-extrabold wrap-break-word">
						<EditableTitle nodeId={node.id} title={node.title ?? node.path.split(/[\\/]/).pop() ?? ""} />
					</div>
					<div class="flex flex-row space-x-2">
						<div class="down_pdf underline cursor-pointer hover:text-primary transition-colors duration-200">Download</div>
						<div
							//onClick={() => setStore("pdfFile", node.path)}
							onClick={() => window.api.openFileDefault(node.path).catch((e) => console.error(e))}
							class="open_pdf underline cursor-pointer hover:text-primary transition-colors duration-200"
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
