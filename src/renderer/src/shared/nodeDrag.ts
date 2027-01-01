import { onCleanup } from "solid-js"
import { store, setStore } from "./store"
import { type NodeUnion } from "../types"
import { addSelected, saveChanges } from "./utils"
import moveNode from "./moveNode"
import { findNodeById, updateChildPosition, updatePosition, updateZIndex } from "./update"

function isOverlapping(mouseX: number, mouseY: number, targetEl: Element) {
	const rect = targetEl.getBoundingClientRect()

	return mouseX >= rect.left && mouseX <= rect.right && mouseY >= rect.top && mouseY <= rect.bottom
}

export function useDraggable(node: NodeUnion, is_child: boolean = false, ignoredElements?: { tags?: string[]; classes?: string[]; ids?: string[] }) {
	let element: HTMLElement | null = null
	let startX = 0
	let startY = 0
	let initialMouseX = 0
	let initialMouseY = 0
	let currentX = 0
	let currentY = 0
	let targets = document.querySelectorAll(".column, .board")
	const threshold = 1
	const ignoredSelectors =
		(ignoredElements?.classes?.length || 0) > 0 || (ignoredElements?.ids?.length || 0) > 0 || (ignoredElements?.tags?.length || 0) > 0
			? [
				".child_node",
				...(ignoredElements?.classes || []).map((cls) => `.${cls}`),
				...(ignoredElements?.ids || []).map((id) => `#${id}`),
				...(ignoredElements?.tags || [])
			].join(", ")
			: ".child_node"

	const startDrag = (e: PointerEvent) => {
		element = e.currentTarget as HTMLElement
		console.info("moving:", element)
		if (e.button == 2) {
			console.info("rightclick onm -----", element.id)
			setStore("selectedNodes", (prev) => {
				if (element) {
					const next = new Set(prev)
					next.add(element.id)
					return next
				}
			})
			return
		}

		if (store.showColorMenu) setStore("showColorMenu", false)
		//? at leastit helps with removing the ghost when dragging an image
		//? other thatn that im not sure
		//? not needed any more when we use pointer-events-none because we need the rest of the node to be clickable
		//if (node.type === NodeType.Image) e.preventDefault()

		// dont accept middle mouse click, as well as ctrl click
		if (e.button !== 0 || e.ctrlKey) return
		// if it is not a child ignore elemnts with these classNames

		//? maybe should handle it in its file
		//if ((e.target as HTMLElement).closest(".tasklist_handle")) {
		//  // todo: reorder task items
		//  return;
		//}

		if (!is_child) if ((e.target as HTMLElement).closest(ignoredSelectors)) return

		//? update here because new colmns could appear later
		targets = document.querySelectorAll(".column, .board")

		console.info("started dragging:", node.id)
		//? increased the z-index, to +1 of the highest

		updateZIndex(node.id)
		setStore("dragging", node.id)

		const scale = store.viewport?.scale ?? 1
		startX = (e.clientX - store.viewport.x) / scale - node.x
		startY = (e.clientY - store.viewport.y) / scale - node.y

		initialMouseX = e.clientX
		initialMouseY = e.clientY


		window.addEventListener("pointermove", onMove)
		window.addEventListener("pointerup", onUp)
	}

	const onMove = (e: PointerEvent) => {
		console.info("moving:", node.id)
		const scale = store.viewport?.scale ?? 1
		let x = (e.clientX - store.viewport.x) / scale - startX
		let y = (e.clientY - store.viewport.y) / scale - startY

		// if (!store.nodes.find((n) => n.id === node.id)) return;

		//TODO: updating store on every move might be bad for performance
		//TODO: make it change the translate values of the HTMLdiv and on drag end update the store positions
		if (!is_child) {
			console.log(x, y)
			// todo: needs fixing
			currentX = x >= 0 ? x : 0
			currentY = y >= 0 ? y : 0

			// fast DOM update
			if (element) {
				element.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`
			}

			//? move selected nodes with the moved node
			if (store.selectedNodes.size > 1) {
				// here we want to move other selected items with the same movements as the controlled item which is element
				//? make sure the dragged node is in the selected nodes to mass drag
				if (!store.selectedNodes.has(node.id)) {
					setStore("selectedNodes", new Set())
					return
				}
				const primaryNode = findNodeById(node.id)
				const dx = (primaryNode?.x ?? 0) - currentX
				const dy = (primaryNode?.y ?? 0) - currentY
				store.selectedNodes.forEach((n) => {
					if (n != node.id) {
						const nn = findNodeById(n)
						//@ts-ignore
						document.getElementById(n).style.transform = `translate3d(${nn.x - dx}px, ${nn.y - dy}px, 0)`
					}
				})
			}
		} else {
			updateChildPosition(node.id, x, y)
		}

		//! could cause some performance issues if there is alot of column nodes on the canvas
		//* introducting debounce can reduce the number of calls and improve performance
		targets.forEach((target) => {
			const isInside = isOverlapping(e.clientX, e.clientY, target)
			const sameType = target.classList.contains(node.type.toLowerCase())
			if (isInside && !sameType) {
				target.classList.add("child_container_hover")
			} else {
				target.classList.remove("child_container_hover")
			}
		})

		store.arrowLines.get(node.id)?.forEach((line) => {
			line.position()
		})
	}

	const onUp = (e: PointerEvent) => {
		setStore("dragging", null)
		window.removeEventListener("pointermove", onMove)
		window.removeEventListener("pointerup", onUp)

		//? check if node was not moved, if not select it
		const deltaX = Math.abs((e?.clientX ?? 0) - initialMouseX)
		const deltaY = Math.abs((e?.clientY ?? 0) - initialMouseY)
		const didMove = deltaX > threshold || deltaY > threshold
		if (!didMove && e) {
			if ((e.target as HTMLElement).closest(ignoredSelectors)) {
				//? add clicked child element to the selected lsit
				if (e.shiftKey) {
					addSelected(e, node.id)
				} else {
					const newSet = new Set([node.id])
					setStore("selectedNodes", newSet)
				}
				return
			}
			if (store.selectedNodes.size === 0) {
				const newSet = new Set([node.id])
				setStore("selectedNodes", newSet)
			} else {
				if (e.shiftKey) {
					addSelected(e, node.id)
				} else {
					const newSet = new Set([node.id])
					setStore("selectedNodes", newSet)
				}
			}
			return
		}

		//? for transfering children to other nodes
		let movedToOtherNode = false
		const targets = document.querySelectorAll(
			`.column:not(#${node.id}), .board:not(#${node.id}), .breadcrumb` // exclud the dragged column from the search for overlapp (when dragging a column it leads to running the overlap logic on its self)
		)
		// todo: stop foreeach when finished
		targets.forEach((target) => {
			//! fix this e. error
			const isInside = isOverlapping(e.clientX, e.clientY, target)
			target.classList.remove("child_container_hover")

			if (is_child) {
				if (isInside) {
					moveNode(node.id, target.id, true)
					movedToOtherNode = true
				}
			} else {
				if (isInside) {
					if (store.selectedNodes.size > 1) {
						store.selectedNodes.forEach((nodeId) => {
							moveNode(nodeId, target.id)
							movedToOtherNode = true
						})
					} else {
						moveNode(node.id, target.id)
						movedToOtherNode = true
					}
				}
			}
		})

		//? moved inside this canvas
		if (!movedToOtherNode) {
			if (is_child) {
				const targets = document.querySelectorAll(`#${node.id}`)
				console.info(targets[0].getBoundingClientRect())
				moveNode(node.id, "None", true, true, {
					x: (Math.round(targets[0].getBoundingClientRect().x / 10) * 10) / store.viewport.scale,
					y: (Math.round(targets[0].getBoundingClientRect().y / 10) * 10) / store.viewport.scale
				})
				//TODO: snap to grid
			} else {
				const [gx, gy] = store.snapGrid ? store.snapGrid : [1, 1]
				//? move selected nodes with the moved node
				if (store.selectedNodes.size > 1) {
					// here we want to move other selected items with the same movements as the controlled item which is element
					const primaryNode = findNodeById(node.id)
					const dx = (primaryNode?.x ?? 0) - currentX
					const dy = (primaryNode?.y ?? 0) - currentY
					store.selectedNodes.forEach((n) => {
						const nn = findNodeById(n)
						//@ts-ignore
						const snappedX = Math.round((nn.x - dx) / gx) * gx
						//@ts-ignore
						const snappedY = Math.round((nn.y - dy) / gy) * gy
						updatePosition(n, snappedX, snappedY)
					})
				} else {
					//? snap to grid if it is defined
					const scale = store.viewport?.scale ?? 1
					let x = (e.clientX - store.viewport.x) / scale - startX
					let y = (e.clientY - store.viewport.y) / scale - startY
					currentX = x >= 0 ? x : 0
					currentY = y >= 0 ? y : 0
					const snappedX = Math.round((currentX ?? 0) / gx) * gx
					const snappedY = Math.round((currentY ?? 0) / gy) * gy
					updatePosition(node.id, snappedX, snappedY)
				}
			}
		}

		//? extending viewport when needed
		const movedNode = document.getElementById(node.id)
		const rect = movedNode?.getBoundingClientRect()
		const scale = store.viewport.scale || 1
		if (rect) {
			const width = rect.width / scale
			const height = rect.height / scale

			const rightEdge = node.x + width + 50
			const bottomEdge = node.y + height + 50

			if (rightEdge > store.viewport.width) {
				const newWidth = Math.round((rightEdge + 200) / 10) * 10
				setStore("viewport", {
					width: Math.max(newWidth, store.viewport.width)
				})
			}

			if (bottomEdge > store.viewport.height) {
				const newHeight = Math.round((bottomEdge + 200) / 10) * 10
				setStore("viewport", {
					height: Math.max(newHeight, store.viewport.height)
				})
			}
		}

		saveChanges()
	}

	onCleanup(() => {
		console.warn("this is cleanup", node.id)
		window.removeEventListener("pointermove", onMove)
		window.removeEventListener("pointerup", onUp)
	})

	return {
		startDrag
	}
}
