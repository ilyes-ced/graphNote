import { setStore, store } from "../../shared/store"
import { findNodeById, getActiveBoardId, toggleDesc, toggleTitle, updateBoardImg, updateTableFilter, updateTierShowImgDesc } from "../../shared/update"
import { JSX, Show, createEffect, createSignal, onMount } from "solid-js"
import { NodeType } from "../../types"
import { FaSolidImage, FaSolidFilter } from 'solid-icons/fa'
import { TbOutlineNumber0, TbOutlineNumber1, TbOutlineNumber2, TbOutlineNumber3, TbOutlineNumber4, TbOutlineNumber5, TbOutlineNumber6, TbOutlineNumber7, TbOutlineNumber8, TbOutlineNumber9, } from 'solid-icons/tb'

export default () => {
	let root!: HTMLDivElement

	const [color1, setColor1] = createSignal("#EC4899")
	const [color2, setColor2] = createSignal("#8B5CF6")
	const [color3, setColor3] = createSignal("#8B5CF6")

	const [showTitleToggle, setShowTitleToggle] = createSignal(false)
	const [showDescToggle, setShowDescToggle] = createSignal(false)
	const [showBoardToggle, setShowBoardToggle] = createSignal(false)
	const [showBoardTable, setShowBoardTable] = createSignal(false)
	const [showTierListImgDesc, setShowTierListImgDesc] = createSignal(false)

	const [top, setTop] = createSignal(0)

	const setColors = () => {
		const nodeId = store.selectedNodes.values().next().value
		if (nodeId) {
			const node = findNodeById(nodeId)
			setColor1(node?.color ?? "#444444")
			setColor2(node?.top_strip_color ?? "#333333")
			setColor3(node?.textColor ?? getComputedStyle(document.documentElement).getPropertyValue("--color-foreground").trim())
		}
	}

	createEffect(() => {
		if (store.selectedNodes.size === 1) {
			setColors()
		} else if (store.selectedNodes.size > 1) {
			setColors()
		} else {
		}
	})

	onMount(() => {
		createEffect(() => {
			const selected = store.selectedNodes
			const selectedNodes = store.nodes[getActiveBoardId()].filter((user) => selected.has(user.id))
			setShowTitleToggle(false)
			setShowDescToggle(false)

			if (selectedNodes.every((node) => [NodeType.Todo, NodeType.TierList, NodeType.Table].includes(node.type))) {
				setShowTitleToggle(true)
			}
			if (selectedNodes.every((node) => [NodeType.Url, NodeType.Image, NodeType.Color, NodeType.Document, NodeType.Video, NodeType.Audio, NodeType.TierList, NodeType.Table].includes(node.type))) {
				setShowDescToggle(true)
			}
			if (selectedNodes.every((node) => node.type === NodeType.Board)) {
				setShowBoardToggle(true)
			}
			if (selectedNodes.every((node) => node.type === NodeType.Table)) {
				setShowBoardTable(true)
			}
			if (selectedNodes.every((node) => node.type === NodeType.TierList)) {
				setShowTierListImgDesc(true)
			}
		})
	})

	const toggleTitles = () => {
		store.selectedNodes.forEach((node) => {
			toggleTitle(node, "title")
		})
	}

	const toggleDescs = () => {
		store.selectedNodes.forEach((node) => {
			toggleDesc(node)
		})
	}

	const toggleFilter = () => {
		store.selectedNodes.forEach((node) => {
			updateTableFilter(node)
		})
	}

	const toggleTierImgDesc = () => {
		store.selectedNodes.forEach((node) => {
			updateTierShowImgDesc(node)
		})
	}

	const setImgs = (icon?: boolean) => {
		store.selectedNodes.forEach(async (node) => {
			if (icon) {
			} else {
				//? 60x60 any more doesnt look any different unless you zoom
				//? 360 seems to be optimimum in terms of quality to size even when zooming
				const path = await window.api.selectFile({ w: 360, h: 360 })
				updateBoardImg(node, path)
			}
		})
	}

	const pickSvg = (e: MouseEvent) => {
		console.log("fffffffffffffffffffffffffffff")
		console.log("fffffffffffffffffffffffffffff")
		console.log("fffffffffffffffffffffffffffff")
		console.log("fffffffffffffffffffffffffffff")
		console.log("fffffffffffffffffffffffffffff")
		const b = (e.currentTarget as HTMLElement).getBoundingClientRect()
		console.log(e)
		console.log(e.currentTarget)
		console.log(b.top)
		setTop(b.top)
		console.log(b.top - root.getBoundingClientRect().top)
		console.log("fffffffffffffffffffffffffffff")
		console.log("fffffffffffffffffffffffffffff")
	}


	const styleButton = (title: string | Element | undefined, content: string | Element | undefined, func: Function, style?: string | JSX.CSSProperties | undefined) => (
		<div
			class="flex group/hov flex-col space-y-4 overflow-x-visible relative transition duration-200 ease-out hover:translate-x-2 cursor-pointer "
			onClick={() => func()}
		>
			<div>
				<div class="icon flex flex-col justify-center items-center z-10 bg-accent aspect-square group-hover/hov:bg-red-500 pointer-events-auto">
					<div class="flex flex-col size-full p-2">
						<Show when={style !== undefined}>

							<div class="border-b-0 h-1/6 w-full" style={{ background: color2() }}></div>
						</Show>
						<div
							class="h-5/6 w-full flex items-center justify-center"
							style={style}
						>
							{content}
						</div>
					</div>
				</div>
				<p class="text-sm text-center">{title}</p>
			</div>
		</div>
	)


	return (
		<div class="p-2" ref={root}>
			<div class="overflow-hidden w-[65px] p-4 bg-background border-2 border-primary">
				{styleButton("Colors", "A", () => setStore("showColorMenu", !store.showColorMenu), {
					background: color1(),
					color: color3() ?? "var(--color-foreground)"
				})}

				<Show when={showTitleToggle()}>
					{styleButton("Title", "T", toggleTitles)}
				</Show>

				<Show when={showDescToggle()}>
					{styleButton("Desc", "D", toggleDescs)}
				</Show>

				<Show when={showBoardToggle()}>
					{styleButton("Icon", undefined, (e: MouseEvent) => { pickSvg(e) })}
					{styleButton("Image", <FaSolidImage />, () => setImgs())}
				</Show>

				<Show when={showBoardTable()}>
					{styleButton("filtering", <FaSolidFilter />, (e: MouseEvent) => { toggleFilter() })}
				</Show>

				<Show when={showTierListImgDesc()}>
					{styleButton("Img Desc", "D", (e: MouseEvent) => { toggleTierImgDesc() })}
				</Show>


			</div >

			<StylesModal top={top()} />
		</div >
	)
}




const StylesModal = (props: { top: number }) => {

	const svgClass = "border border-transparent cursor-pointer p-2 hover:border-primary hover:bg-card"

	return (
		<div
			class={`z-[10000] transition-all duration-200 ease-in-out absolute left-full ml-1 [box-shadow:5px_5px_var(--color-primary)] w-fit
          ${props.top !== 0 ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"}`}
			style={{ top: `${props.top}px` }}
		>
			<div id="edgeSelectMenu" class="border-2 border-border p-2 w-fit bg-background grid grid-cols-[repeat(5,max-content)]">
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber0 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber1 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber2 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber3 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber4 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber5 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber6 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber7 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber8 /></div>
				<div onClick={updateBoardImg(props.nodeId)} class={svgClass}><TbOutlineNumber9 /></div>
			</div>
		</div>
	)
}