import { Board } from "../../types"
import { defaultViewportZoom, setStore, store } from "../../shared/store"
import { useDraggable } from "../../shared/nodeDrag"
import { findNodeById } from "../../shared/update"
import { VsCode } from 'solid-icons/vs'
import EditableTitle from "./EditableTitle"
import { Match, Switch, createEffect, createSignal, onMount } from "solid-js"
import { readImage } from "../../shared/utils"

type BoardProps = Board & {
	is_child?: boolean
}

export default (node: BoardProps) => {
	const { startDrag } = useDraggable(node, node.is_child)
	const [imgSrc, setImgSrc] = createSignal("")

	//const iconType = (icon_path: string): "svg" | "img" => {
	//  console.log(icon_path);
	//  console.log();
	//
	//  switch (icon_path.split(".").slice(-1)[0]) {
	//    case "svg":
	//      return "svg";
	//    case "png":
	//      return "img";
	//    case "jpg":
	//      return "img";
	//    case "jpeg":
	//      return "img";
	//
	//    default:
	//      return "img";
	//  }
	//};

	const handleDoubleClick = () => {
		setStore("selectedNodes", new Set())
		setStore("viewport", {
			x: 0,
			y: 0,
			width: 4000,
			height: 4000,
			scale: defaultViewportZoom
		})
		console.error("double clicked the board", node.id)
		const board = findNodeById(node.id)
		setStore("activeBoards", (items) => [...items, { title: (board as Board).title, id: (board as Board).id }])
		//? when changing workspace deselect selected nodes
		setStore("selectedNodes", new Set([]))


		//? has to do with the back/forward boards logic Pan.tsx, not sure if its effective
		setStore("oldActiveBoards", []);

		// reset viewport data
		setStore("viewport", {
			x: 0,
			y: 0
		})
	}


	const loadImage = async () => {
		try {
			setImgSrc(await readImage(node.img ?? ""))
		} catch (err) {
			setImgSrc(await readImage("image/placeholder.png"))
		}
	}
	onMount(async () => {
		if (node.img) {
			loadImage()
		}
	})
	createEffect(() => {
		console.log(node.img)
		loadImage()
	})

	//Todo: remove this later it causes it to be undraggable in the ref={}
	return (
		<div
			onPointerDown={startDrag}
			class="board flex flex-col justify-center items-center outline outline-transparent -outline-offset-2"
			classList={{
				"node px-[40px] py-[10px] pb-[12px]": !node.is_child,
				"child_node flex flex-row justify-start p-2 pl-2.5 ": node.is_child
			}}
			id={node.id}
			style={{
				background: node.is_child
					? node.color
						? `${node.color}20`
						: "color-mix(in oklab, var(--color-primary) 20%, transparent)"
					: "transparent",
				outline: `2px solid ${node.color ? node.color : "var(--color-primary)"}`,
				width: node.is_child ? "100%" : "60px",
				"z-index": node.zIndex,
				//"border-radius": node.is_child ? "" : "15px",
				transform: `translate3d(${node.x}px, ${node.y}px, 0)`
			}}
		>
			<div
				onDblClick={handleDoubleClick}
				class="board_icon flex flex-col justify-center items-center cursor-pointer border-2 border-transparent"
				classList={{
					"border-white": store.selectedNodes.has(node.id)
				}}
				style={{
					background: node.color ? node.color : "var(--color-primary)",
					width: "60px",
					height: "60px",
					"margin-right": node.is_child ? "10px" : ""
					// "border-radius": node.is_child ? "10px" : "15px",
				}}
			>

				<Switch fallback={<VsCode class="size-full p-2" />}>
					<Match when={node.icon}>
						icon
					</Match>
					<Match when={node.img}>
						<img class="pointer-events-none h-full object-cover object-cente" src={imgSrc()} alt={node.img} />
					</Match>
				</Switch>



			</div>
			<div class="text_container flex flex-col justify-center items-center" style={{ color: node.textColor ?? "var(--color-foreground)" }}>
				<div
					classList={{
						"board_text mt-2.5 mb-1.5 text-nowrap": !node.is_child,
						"board_text_child self-start mb-1.5": node.is_child
					}}
				>
					<EditableTitle nodeId={node.id} title={node.title} />
				</div>
				<div
					classList={{
						"board_content text-grey": !node.is_child,
						"board_content_child text-grey self-start": node.is_child
					}}
				>
					<div class="subtitle text-center text-nowrap">{store.nodes[node.id]?.length ?? 0} cards</div>
				</div>
			</div>
		</div>
	)
}
