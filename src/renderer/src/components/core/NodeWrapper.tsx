import { JSX, Show, createSignal, onCleanup, onMount } from "solid-js"
import { NodeType, NodeUnion } from "../../types"
import { useDraggable } from "../../shared/nodeDrag"
import { useResize } from "../../shared/useResize"
import { getActiveBoardId, updateNodeWidth } from "../../shared/update"
import ResizeHandle from "../nodes/resizeHandle"
import FullscreenHandle from "../nodes/FullscreenHadle"
import { setStore, store } from "../../shared/store"

interface nodeProps {
	node: NodeUnion
	children: JSX.Element
	isChildNode?: boolean
}

const ignoredClasses = (
	nodeType: NodeType
): {
	tags?: string[]
	classes?: string[]
	ids?: string[]
} => {
	const baseResult: {
		tags?: string[]
		classes?: string[]
		ids?: string[]
	} = (() => {
		switch (nodeType) {
			case NodeType.Column:
				return { classes: ["collapse_icon", "titleHandle"] }
			case NodeType.Note:
				return { tags: ["button"], ids: ["editor"], classes: ["edit_toggle"] }
			case NodeType.Todo:
				return {
					classes: ["taskitem", "taskitem-text", "checkbox-check", "tasklist_handle", "sortable"]
				}
			case NodeType.Table:
				return { tags: ["input"], classes: ["columnSelection", "col_resize_handle", "badgeList", "table_badge_modal"] }
			case NodeType.Activity:
				return {
					classes: ["activityCell", "ch-subdomain-bg", "activityChangers"]
				}
			case NodeType.Image:
				return { ids: ["secondaryEditor"] }
			case NodeType.Url:
				return {
					tags: ["video-player"],
					classes: ["url_input", "extend_toggle", "url_buttons", "youtube_play_button"],
					ids: ["secondaryEditor"]
				}
			case NodeType.Document:
				return { classes: ["down_pdf", "open_pdf"], ids: ["secondaryEditor"] }
			case NodeType.Video:
				return { classes: ["down_vid", "open_vid"] }
			case NodeType.Audio:
				return { classes: ["down_audio", "open_audio"], ids: ["audioPlayer"] }
			case NodeType.Table:
				return { tags: ["table", "td"], classes: ["mainTable"] }
			case NodeType.TierList:
				return {
					classes: ["tierListModal", "tier_list_settings", "tier_list_chevron", "tierRowImage"]
				}
			case NodeType.Mermaid:
				return { classes: ["edit_toggle", "mermaidTextEditor"] }
			default:
				return {}
		}
	})()
	// Ensure "resize_handle" is always present
	return {
		...baseResult,
		classes: Array.from(new Set([...(baseResult.classes ?? []), "resize_handle"]))
	}
}

export default (node: nodeProps) => {
	const [padding, setPadding] = createSignal(0)
	const { startDrag } = useDraggable(node.node, node.isChildNode, ignoredClasses(node.node.type))

	//? if node is color than its half the width because it looks niced small
	const initWidth =
		node.node.type === NodeType.Color ? 150 : (store.nodes[getActiveBoardId()].find((n) => n.id === node.node.id)?.width ?? undefined)

	const { width, startResize } = useResize(initWidth, (newWidth: number) => {
		updateNodeWidth(node.node.id, newWidth)
	})
	const nodeViewer = () => {
		console.log("tttttttttttttttttt")
		setStore("nodeViewerNodeId", node.node.id)
	}

	//TODO: fix each node type classname, and the ignored classes in the drag
	let el!: HTMLDivElement
	//? this obsever is only here to detect when the height change on the nodes start of life to make it multiples of 10 in height, after its updated the first time its immediatly remvoed as its not needed
	let observer: ResizeObserver
	onMount(async () => {
		if (!node.isChildNode) {
			observer = new ResizeObserver((entries) => {
				const height = entries[0].contentRect.height
				const [_, gy] = store.snapGrid ? store.snapGrid : [1, 1]
				const newH = Math.ceil((height ?? 0) / gy) * gy
				if (newH - height - 3 < 0) {
					setPadding(newH - height - 3 + 10)
				} else {
					setPadding(newH - height - 3)
				}
			})
			observer.observe(el)
		}
	})
	onCleanup(() => {
		if (!node.isChildNode) {
			observer.disconnect()
		}
	})

	return (
		<div
			onPointerDown={startDrag}
			class={`${node.node.type.toLowerCase()} border-2 border-transparent`} // border-background
			classList={{
				child_node: node.isChildNode,
				"node group/resize": !node.isChildNode,
				selected_node: store.selectedNodes.has(node.node.id),
				"group/collapse": node.node.type === NodeType.Column,
				"group/edit": node.node.type === NodeType.Note || node.node.type === NodeType.Mermaid,
				"group/extend": node.node.type === NodeType.Url,
				"flex flex-col justify-center items-center": node.node.type === NodeType.Board,
				"flex flex-row justify-start p-2 pl-2.5": node.node.type === NodeType.Board && node.isChildNode
			}}
			id={node.node.id}
			style={{
				width: node.isChildNode ? "100%" : width() ? `${(width() ?? 0) + 1}px` : "fit-content",
				background: "transparent",
				"z-index": node.node.zIndex,
				transform: `translate3d(${node.node.x}px, ${node.node.y}px, 0)`,
				color: node.node.textColor ?? "var(--color-foreground)",
			}}
		>
			<div
				class=""
				style={{
					background: node.node.color ?? "var(--color-card)" //? if this doesnt exist, .node in App.css will take care of it
				}}
			>
				{/* 
				<div class="absolute z-1000">
					{padding()}ll{node.node.x}-{node.node.y}
				</div>
				*/}

				{/* width() */}
				{/* node.isChildNode ? "100%" : width() ? `${width()}px` : "fit-content" */}
				<Show when={node.node.top_strip_color}>
					<div class="absolute top-0 left-0 top_strip h-1 w-full z-2" style={{ background: node.node.top_strip_color }}></div>
				</Show>

				<div class="padding_div" style={{ "padding-bottom": `${padding() / 2}px` }}></div>
				<div class="child_div" ref={el}>
					{/* padding(): this padding is maybe best given to the child to decide its position based on the node for better appearance and more consistency */}
					{/* give to child: {padding()} */}
					{node.children}
				</div>
				{/*TODO: this is better inside each node so we can set wherre it goes inside each node */}
				<div class="padding_div" style={{ "padding-bottom": `${padding() / 2}px` }}></div>

				<Show when={!node.isChildNode}>
					<ResizeHandle startResizeFunction={startResize} />
				</Show>

				<Show when={node.node.type !== NodeType.Column && node.node.type !== NodeType.Color}>
					<FullscreenHandle startNodeViewer={nodeViewer} />
				</Show>
			</div>
		</div >
	)
}
