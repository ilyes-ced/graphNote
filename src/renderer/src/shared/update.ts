import { Board, Image, Color, Column, NodeType, NodeUnion, Note, Table, Task, Activity, Todo, Url, ColorType, Document, TierList, Tier, Edge, EdgeType, ColumnType, Mermaid } from "../types"
import { setStore, store } from "./store"
import { saveChanges } from "./utils"
import { actionsMiddleware } from "./actions"
import { reconcile, unwrap } from "solid-js/store"
import { colornames } from "color-name-list"
import nearestColor from "nearest-color"

const cloneTasks = (tasks: Task[]): Task[] => unwrap(tasks).map((t) => ({ ...t }))

const locateNode = (nodeId: string) => {
	for (const [parentId, nodes] of Object.entries(store.nodes)) {
		const index = nodes.findIndex((n) => n.id === nodeId)
		if (index !== -1) return { parentId, index }
	}
}

const reorderTasks = (nodeId: string, tasks: Task[]) => {
	const loc = locateNode(nodeId)
	if (!loc) return

	const oldTasks = cloneTasks((store.nodes[loc.parentId][loc.index] as any).tasks ?? [])
	const newTasks = cloneTasks(tasks)

	// Resolve the node at call time and always store a fresh copy
	const apply = (value: Task[]) => {
		const l = locateNode(nodeId)
		if (!l) return
		setStore("nodes", l.parentId, l.index, "tasks", cloneTasks(value))
		saveChanges()
	}

	apply(newTasks)

	return {
		undo: () => apply(oldTasks),
		redo: () => apply(newTasks)
	}
}

const updateTask = (nodeId: string, value: string | boolean, taskIndex: number) => {
	const loc = locateNode(nodeId)
	if (!loc) return

	const node = store.nodes[loc.parentId][loc.index] as any
	if (!Array.isArray(node.tasks) || !node.tasks[taskIndex]) return

	const key = typeof value === "boolean" ? "check" : "text"
	const oldValue = node.tasks[taskIndex][key]
	if (oldValue === value) return // nothing changed -> no history entry

	const apply = (v: string | boolean) => {
		const l = locateNode(nodeId)
		if (!l) return
		setStore("nodes", l.parentId, l.index, "tasks", taskIndex, key, v)
		saveChanges()
	}

	apply(value)

	return {
		undo: () => apply(oldValue),
		redo: () => apply(value)
	}
}


const toggleTitle = (nodeId: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const show = store.nodes[parentId][index].showTitle

			if (store.nodes[parentId][index].title == "") {
				setStore("nodes", parentId, index, "title", "Title")
			}

			setStore("nodes", parentId, index, "showTitle", !show)
			saveChanges()
			return {
				undo() {
					setStore("nodes", parentId, index, "showTitle", show)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "showTitle", !show)
					saveChanges()
				}
			}
		}
	}
}

const toggleDesc = (nodeId: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const show = store.nodes[parentId][index].showDescription
			setStore("nodes", parentId, index, "showDescription", !show)
			saveChanges()
			return {
				undo() {
					setStore("nodes", parentId, index, "showDescription", show)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "showDescription", !show)
					saveChanges()
				}
			}
		}
	}
}

//? update Note text content
const updateNote = (nodeId: string, newValue: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const oldValue = store.nodes[parentId][index].text
			setStore("nodes", parentId, index, "text", newValue)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "text", oldValue)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "text", newValue)
					saveChanges()
				}
			}
		}
	}
}

//? update URL node url
const updateURL = (nodeId: string, newValue: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const oldValue = store.nodes[parentId][index].url
			console.log(oldValue)
			console.log(newValue)
			setStore("nodes", parentId, index, "url", newValue)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "url", oldValue)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "url", newValue)
					saveChanges()
				}
			}
		}
	}
}


const changeToUrlNode = (nodeId: string, url: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			setStore("nodes", parentId, index, (oldNote) => ({
				...oldNote,
				type: NodeType.Url,
				url: url
			}))
			break
		}
	}
	saveChanges()
}

const updateUrlThumb = (nodeId: string, imgPath: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			setStore("nodes", parentId, index, "thumbnailImg", imgPath)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "thumbnailImg", null)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "thumbnailImg", imgPath)
					saveChanges()
				}
			}
		}
	}
}

const getActiveBoardId = (): string => {
	return store.activeBoards[store.activeBoards.length - 1].id
}

//? on dragstart, increase the z index of dragged node to make appear on top always
//TODO: change to indlude only the current active board
//TODO: change to include child elemnts as well
const updateZIndex = (nodeId: string) => {
	const activeBoardId = store.activeBoards.at(-1)?.id
	if (!activeBoardId) return

	const boardNodes = store.nodes[activeBoardId] ?? []
	const index = boardNodes.findIndex((n) => n.id === nodeId)
	if (index === -1) return

	const oldZ = boardNodes[index].zIndex ?? 0
	const newZ = Math.max(...boardNodes.map((n) => n.zIndex ?? 0)) + 1

	setStore("nodes", activeBoardId, index, "zIndex", newZ)

	// return {
	//   undo() {
	//     setStore("nodes", activeBoardId, index, "zIndex", oldZ);
	//   },
	//   redo() {
	//     setStore("nodes", activeBoardId, index, "zIndex", newZ);
	//   },
	// };
}

//? update node position

const updateMovingPosition = (nodeId: string, x: number, y: number) => {
	const activeBoardId = getActiveBoardId()
	const boardNodes = store.nodes[activeBoardId] ?? []
	const index = boardNodes.findIndex((n) => n.id === nodeId)
	if (index !== -1) {
		if (x > 0) setStore("nodes", activeBoardId, index, "x", x)
		if (y > 0) setStore("nodes", activeBoardId, index, "y", y)
	}
}

const updatePosition = (nodeId: string, x: number, y: number) => {
	console.info("updating the position of node: ", nodeId, x, y)
	const activeBoardId = getActiveBoardId()
	const boardNodes = store.nodes[activeBoardId] ?? []

	const index = boardNodes.findIndex((n) => n.id === nodeId)
	if (index !== -1) {
		const oldX = boardNodes[index].x
		const oldY = boardNodes[index].y

		if (x > 0) setStore("nodes", activeBoardId, index, "x", x)
		if (y > 0) setStore("nodes", activeBoardId, index, "y", y)
		saveChanges()

		return {
			undo() {
				setStore("nodes", activeBoardId, index, "x", oldX)
				setStore("nodes", activeBoardId, index, "y", oldY)
				saveChanges()
			},
			redo() {
				setStore("nodes", activeBoardId, index, "x", x)
				setStore("nodes", activeBoardId, index, "y", y)
				saveChanges()
			}
		}
	}

	saveChanges()
}

//? update node position for arrow keys
const incrementSelectedNodesPositions = (dx: number, dy: number) => {
	const activeBoardId = store.activeBoards.at(-1)?.id
	if (!activeBoardId) return

	const affected = Array.from(store.selectedNodes)
		.map((id) => {
			const index = (store.nodes[activeBoardId] ?? []).findIndex((n) => n.id === id)
			if (index === -1) return null
			const node = store.nodes[activeBoardId][index]
			return { index, oldX: node.x, oldY: node.y, newX: node.x + dx, newY: node.y + dy }
		})
		.filter(Boolean) as { index: number; oldX: number; oldY: number; newX: number; newY: number }[]

	if (!affected.length) return

	affected.forEach((n) => {
		setStore("nodes", activeBoardId, n.index, "x", n.newX)
		setStore("nodes", activeBoardId, n.index, "y", n.newY)
	})
	saveChanges()

	return {
		undo() {
			affected.forEach((n) => {
				setStore("nodes", activeBoardId, n.index, "x", n.oldX)
				setStore("nodes", activeBoardId, n.index, "y", n.oldY)
			})
			saveChanges()
		},
		redo() {
			affected.forEach((n) => {
				setStore("nodes", activeBoardId, n.index, "x", n.newX)
				setStore("nodes", activeBoardId, n.index, "y", n.newY)
			})
			saveChanges()
		}
	}
}

//? update node wdith
const updateNodeWidth = (nodeId: string, width: number) => {
	const activeBoardId = getActiveBoardId()
	const boardNodes = store.nodes[activeBoardId] ?? []

	const index = boardNodes.findIndex((n) => n.id === nodeId)
	if (index !== -1) {
		setStore("nodes", activeBoardId, index, "width", width)
	}

	saveChanges()
}


const updateTableFilter = (nodeId: string) => {
	const activeBoardId = getActiveBoardId()
	const boardNodes = store.nodes[activeBoardId] ?? []
	const index = boardNodes.findIndex((n) => n.id === nodeId)
	if (index !== -1) {
		setStore("nodes", activeBoardId, index, "filter", !store.nodes[activeBoardId][index].filter)
	}
	saveChanges()
}

const updateTierShowImgDesc = (nodeId: string) => {
	const activeBoardId = getActiveBoardId()
	const boardNodes = store.nodes[activeBoardId] ?? []
	const index = boardNodes.findIndex((n) => n.id === nodeId)
	if (index !== -1) {
		setStore("nodes", activeBoardId, index, "showImgDesc", !store.nodes[activeBoardId][index].showImgDesc)
	}
	saveChanges()
}

//? update position of a nested node
const updateChildPosition = (nodeId: string, x: number, y: number) => {
	// find active board id
	// find a column node that has child nodeId
	// we find a column node  by type matching we search all the records with that id if they have our nodeId

	const activeBoardId = getActiveBoardId()

	outerLoop: for (const parentNode of store.nodes[activeBoardId] || []) {
		if (parentNode.type === NodeType.Column) {
			const childNodes = store.nodes[parentNode.id] || []
			for (let i = 0; i < childNodes.length; i++) {
				const node = childNodes[i]
				if (node.id === nodeId) {
					console.log(node)
					setStore("nodes", parentNode.id, i, "x", x)
					setStore("nodes", parentNode.id, i, "y", y)
					break outerLoop
				}
			}
		}
	}

	saveChanges()
}
/* //! very funcky
const updateChildPosition = (nodeId: string, x: number, y: number) => {
  const activeBoardId = store.activeBoards.at(-1)?.id;
  if (!activeBoardId) return;

  outerLoop: for (const parentNode of store.nodes[activeBoardId] ?? []) {
	if (parentNode.type !== NodeType.Column) continue;

	const childNodes = store.nodes[parentNode.id] ?? [];
	for (let i = 0; i < childNodes.length; i++) {
	  const node = childNodes[i];
	  if (node.id === nodeId) {
		const oldX = node.x;
		const oldY = node.y;

		setStore("nodes", parentNode.id, i, "x", x);
		setStore("nodes", parentNode.id, i, "y", y);
		saveChanges();

		return {
		  undo() {
			setStore("nodes", parentNode.id, i, "x", oldX);
			setStore("nodes", parentNode.id, i, "y", oldY);
			saveChanges();
		  },
		  redo() {
			setStore("nodes", parentNode.id, i, "x", x);
			setStore("nodes", parentNode.id, i, "y", y);
			saveChanges();
		  },
		};
	  }
	}
  }
};
*/

const findNodeById = (nodeId: string): NodeUnion | undefined => {
	for (const nodes of Object.values(store.nodes)) {
		const found = nodes.find((n) => n.id === nodeId)
		if (found) return found
	}
}

const findEdgeById = (edgeId: string): Edge | undefined => {
	for (const edges of Object.values(store.edges)) {
		const found = edges.find((n) => n.id === edgeId)
		if (found) return found
	}
}



const findParentIdByNodeId = (nodeId: string): string | null => {
	for (const [parentId, childNodes] of Object.entries(store.nodes)) {
		if (childNodes.some((node) => node.id === nodeId)) {
			return parentId
		}
	}
	return null
}

const removeNodeById = (nodeId: string, parentId?: string, deleteChildren: boolean = true) => {
	const activeBoardId = store.activeBoards.at(-1)?.id
	const targetId = parentId ?? activeBoardId
	if (!targetId) return

	const currentNodes = store.nodes[targetId] ?? []
	const index = currentNodes.findIndex((n) => n.id === nodeId)
	if (index === -1) return

	const removedNode = currentNodes[index]
	const removedNodeChildren = store.nodes[removedNode.id]
	const updated = [...currentNodes.slice(0, index), ...currentNodes.slice(index + 1)]

	const type = currentNodes[index].type
	if ([NodeType.Board, NodeType.Column].includes(type)) {
		//TODO: delete its nested nodes, while keeping them restorable
		console.log("deleting:", removedNode.id)
		console.log("deleting:", removedNodeChildren)
	} else if ([NodeType.Image, NodeType.Document].includes(type)) {
		//TODO: delete the file from the GraphNote folder
		// restoring Media might be impossible or hard
	} else if ([NodeType.Url].includes(type)) {
		//? for later when we add downloading the youtube video, we delete it if the URL is deleted
	}

	setStore("nodes", targetId, updated)
	if (deleteChildren) {
		setStore("nodes", removedNode.id, undefined!)
	}
	saveChanges()

	return {
		undo() {
			setStore("nodes", targetId, currentNodes)
			if (deleteChildren) {
				setStore("nodes", removedNode.id, removedNodeChildren)
			}
			saveChanges()
		},
		redo() {
			setStore("nodes", targetId, updated)
			if (deleteChildren) {
				setStore("nodes", removedNode.id, undefined!)
			}
			saveChanges()
		}
	}
}
const removeEdgeById = (edgeId: string) => {
	const activeBoardId = store.activeBoards.at(-1)?.id
	if (!activeBoardId) return

	const currentEdges = store.edges[activeBoardId] ?? []
	const index = currentEdges.findIndex((n) => n.id === edgeId)
	if (index === -1) return

	const updated = [...currentEdges.slice(0, index), ...currentEdges.slice(index + 1)]

	setStore("edges", activeBoardId, updated)
	saveChanges()

	return {
		undo() {
			setStore("edges", activeBoardId, currentEdges)
			saveChanges()
		},
		redo() {
			setStore("edges", activeBoardId, updated)
			saveChanges()
		}
	}
}

/*
const addNode = (
  newNode: NodeUnion,
  // x: number,
  // y: number,
  //* if is set to tru, node is sent to active board = canvas
  //* if it is set, node is sent to another node
  targetEdgeId?: string
) => {
  if (targetNodeId) {
	setStore("nodes", targetNodeId, (nodes = []) => [...nodes, newNode]);
  } else {
	const activeBoardId = getActiveBoardId();
	setStore("nodes", activeBoardId, (nodes = []) => [...nodes, newNode]);
  }

  saveChanges();
};
*/
//! when putting child in coolumn and doing undo, it goes out of parent but not back to canvas
//! also the opposit doesnt work
const addNode = (newNode: NodeUnion, targetNodeId?: string) => {
	const activeBoardId = store.activeBoards.at(-1)?.id
	const targetId = targetNodeId ?? activeBoardId
	if (!targetId) return

	const currentNodes = store.nodes[targetId] ?? []

	setStore("nodes", targetId, [...currentNodes, newNode])
	saveChanges()

	return {
		undo() {
			setStore("nodes", targetId, currentNodes)
			saveChanges()
		},
		redo() {
			setStore("nodes", targetId, [...currentNodes, newNode])
			saveChanges()
		}
	}
}

const generateNewId = (): string => {
	const allNodes = Object.values(store.nodes).flat()
	let maxId = 0

	for (const node of allNodes) {
		const match = node.id.match(/^node_(\d+)$/)
		if (match) {
			const num = parseInt(match[1], 10)
			if (num > maxId) maxId = num
		}
	}

	return `node_${maxId + 1}`
}

const generateNewEdgeId = (): string => {
	const allEdges = Object.values(store.edges).flat()
	let maxId = 0

	for (const edge of allEdges) {
		const match = edge.id.match(/^edge_(\d+)$/)
		if (match) {
			const num = parseInt(match[1], 10)
			if (num > maxId) maxId = num
		}
	}

	return `edge_${maxId + 1}`
}

const generateNewNode = (type: NodeType, x: number, y: number): NodeUnion => {
	const base = {
		id: generateNewId(),
		type,
		width: 300,
		x,
		y,
		index: 0
	}

	switch (type) {
		case NodeType.Note:
			return {
				...base,
				text: '{"type":"doc","content":[{"type":"paragraph"}]}'
			} satisfies Note

		case NodeType.Comment:
			return {
				...base,
				comment: ""
			}

		case NodeType.Todo:
			return {
				...base,
				showTitle: false,
				title: "Title",
				tasks: [{ text: "", check: false, nestLevel: 0 }]
			} satisfies Todo

		case NodeType.Table:
			return {
				...base,
				cols: [
					{ key: "name", title: "Name", typeDef: ColumnType.String },
					{ key: "age", title: "Age", typeDef: ColumnType.Number },
					{ key: "active", title: "Active", typeDef: ColumnType.Boolean },
					{ key: "joinedAt", title: "Joined", typeDef: ColumnType.Date },
					{ key: "status", title: "Status", typeDef: ColumnType.Badge },
					{ key: "skills", title: "Skills", typeDef: ColumnType.Badge },
				],
				rows: [
					{
						checked: true,
						name: "Amina Benali",
						age: 29,
						active: true,
						joinedAt: "2024-03-15",
						status: ["in-progress"],
						skills: ["react", "solid"],
					},
					{
						checked: true,
						name: "Karim Haddad",
						age: 34,
						active: false,
						joinedAt: "2023-11-02",
						status: ["done"],
						skills: ["node"],
					},
					{
						checked: false,
						name: "Sara Messaoudi",
						age: null,              // empty number cell
						active: true,
						joinedAt: null,         // empty date cell
						status: [],             // no badge selected
						skills: ["solid", "node", "react"],
					},
				],
				width: undefined,
				showDescription: false,
				description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}',
				showTitle: false,
				title: "",
				filter: false,
				rowsPerPage: 10,
				activePage: 1
			} satisfies Table

		case NodeType.Url:
			return {
				...base,
				url: "",
				showDescription: false,
				description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'
			} satisfies Url

		case NodeType.Board:
			return {
				...base,
				title: "New Board",
			} satisfies Board

		case NodeType.Column:
			return {
				...base,
				title: "New Column"
			} satisfies Column

		case NodeType.Document:
			return {
				...base,
				path: "", // TODO: in the Document node; when the user creates a new one make it a file upload
				showDescription: false,
				description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'
			} satisfies Document

		case NodeType.Color:
			let letters = "0123456789ABCDEF";
			let color: ColorType = '#';
			// consist of 6 letter or digits
			for (let i = 0; i < 6; i++)
				color += letters[(Math.floor(Math.random() * 16))];

			const colors = colornames.reduce((acc: any, { name, hex }) => {
				acc[name] = hex
				return acc
			}, {})
			const nearest = nearestColor.from(colors)
			const result = nearest(color)

			return {
				...base,
				colorValue: color, //TODO: randomize it
				showDescription: true,
				//? the dependencies 'color-name-list nearest-color' for this function are too heavy reconsider keeping it
				description: `{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null},"content":[{"type":"text","text":"${result.name}"}]}]}`
			} satisfies Color

		case NodeType.Image:
			return {
				...base,
				path: "",
				showDescription: false,
				description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'
			} satisfies Image

		case NodeType.Activity:
			return {
				...base,
				// TODO: Fill once you define what Activity contains
				width: undefined,
				progress: {}
			} as Activity

		case NodeType.TierList:
			return {
				...base,
				title: "Title",
				description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}',
				showTitle: false,
				showDescription: false,
				width: 1000,
				showImgDesc: false,
				tiers: [
					{
						id: 0,
						tier: "S",
						color: "#ff7f7f",
						imgPaths: [],
					},
					{
						id: 1,
						tier: "A",
						color: "#ffbf7f",
						imgPaths: [],
					},
					{
						id: 2,
						tier: "B",
						color: "#ffdf7f",
						imgPaths: [],
					},
					{
						id: 3,
						tier: "C",
						color: "#ffff7f",
						imgPaths: [],
					},
					{
						id: 4,
						tier: "D",
						color: "#bfff7f",
						imgPaths: [],
					},
					{
						id: 5,
						tier: "F",
						color: "#7fff7f",
						imgPaths: [],
					},
				]
			} as TierList
		case NodeType.Mermaid:
			return {
				...base,
				graph: "flowchart LR\n    Text[Diagram text] --> Engine[Mermaid]\n    Engine --> SVG[SVG]\n    Engine --> ASCII[ASCII / Unicode]",
				title: "Title",
				showTitle: false,
				showDescription: false,
				description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'
			} satisfies Mermaid


		default:
			throw new Error(`Unsupported node type: ${type}`)
	}
}

const newNode = (type: NodeType, x: number, y: number) => {
	const activeBoardId = getActiveBoardId()

	//todo: adjust the x and y to scale as well
	console.log("creating a new node with coords : ", x, y)
	let [snappedX, snappedY] = [x, y]
	if (store.snapGrid) {
		snappedX = Math.round(x / 10) * 10
		snappedY = Math.round(y / 10) * 10
	}

	const node = generateNewNode(type, snappedX ?? x, snappedY ?? y)

	setStore("nodes", activeBoardId, (nodes = []) => [...nodes, node])
	saveChanges()
	updateZIndex(node.id)

	return {
		undo() {
			setStore("nodes", activeBoardId, (nodes = []) => nodes.filter((n) => n.id !== node.id))
			saveChanges()
		},
		redo() {
			setStore("nodes", activeBoardId, (nodes = []) => [...nodes, node])
			saveChanges()
		}
	}
}

const newEdge = (x: number, y: number) => {
	const activeBoardId = getActiveBoardId()

	//todo: adjust the x and y to scale as well
	console.log("creating a new node with coords : ", x, y)
	let [snappedX, snappedY] = [x, y]
	if (store.snapGrid) {
		snappedX = Math.round(x / 10) * 10
		snappedY = Math.round(y / 10) * 10
	}

	const edge = {
		id: generateNewEdgeId(),
		srcNodeId: "",
		distNodeId: "",
		srcPoint: { x: x, y: y },
		distPoint: { x: x + 100, y: y + 100 },
		color: "#ffffff",
		stroke: 2,
		label: "",
		style: "solid",
		type: EdgeType.straight,
		srcArrowHead: "none",
		DistArrowHead: "normal"
	}

	setStore("edges", activeBoardId, (edges = []) => [...edges, edge])
	saveChanges()

	return {
		undo() {
			setStore("edges", activeBoardId, (edges = []) => edges.filter((n) => n.id !== edge.id))
			saveChanges()
		},
		redo() {
			setStore("edges", activeBoardId, (edges = []) => [...edges, edge])
			saveChanges()
		}
	}
}

const newImageNode = (img: string, x: number, y: number) => {
	console.log("new image node")
	const activeBoardId = getActiveBoardId()

	//todo: adjust the x and y to scale as well

	let snappedX: number = x,
		snappedY: number = y
	if (store.snapGrid) {
		snappedX = Math.round(x / 10) * 10
		snappedY = Math.round(y / 10) * 10
	}

	const imageNode = {
		id: generateNewId(),
		type: NodeType.Image,
		width: 300,
		x: snappedX,
		y: snappedY,
		index: 0,
		path: img,
		title: "Untitled Image",
		description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'
	}

	setStore("nodes", activeBoardId, (nodes = []) => [...nodes, imageNode])
	updateZIndex(imageNode.id)
	saveChanges()

	return {
		undo() {
			setStore("nodes", activeBoardId, (nodes = []) => nodes.filter((n) => n.id !== imageNode.id))
			saveChanges()
		},
		redo() {
			setStore("nodes", activeBoardId, (nodes = []) => [...nodes, imageNode])
			saveChanges()
		}
	}
}


import type { JSONContent } from "@tiptap/core";
export function textToTiptap(text: string): JSONContent {
	const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);

	return {
		type: "doc",
		content: lines.map(line =>
			line
				? { type: "paragraph", content: [{ type: "text", text: line }] }
				: { type: "paragraph" } // Tiptap rejects empty text nodes
		),
	};
}

const newNoteNode = (text: string, x: number, y: number) => {
	const activeBoardId = getActiveBoardId()

	let snappedX: number = x,
		snappedY: number = y
	if (store.snapGrid) {
		snappedX = Math.round(x / 10) * 10
		snappedY = Math.round(y / 10) * 10
	}

	const noteNode = {
		id: generateNewId(),
		type: NodeType.Note,
		width: 300,
		x: snappedX,
		y: snappedY,
		index: 0,
		text: JSON.stringify(textToTiptap(text)),
	}

	setStore("nodes", activeBoardId, (nodes = []) => [...nodes, noteNode])
	updateZIndex(noteNode.id)
	saveChanges()

	return {
		undo() {
			setStore("nodes", activeBoardId, (nodes = []) => nodes.filter((n) => n.id !== noteNode.id))
			saveChanges()
		},
		redo() {
			setStore("nodes", activeBoardId, (nodes = []) => [...nodes, noteNode])
			saveChanges()
		}
	}
}


const newUrlNode = (url: string, x: number, y: number) => {
	const activeBoardId = getActiveBoardId()

	let snappedX: number = x,
		snappedY: number = y
	if (store.snapGrid) {
		snappedX = Math.round(x / 10) * 10
		snappedY = Math.round(y / 10) * 10
	}

	const urlNode = {
		id: generateNewId(),
		type: NodeType.Url,
		width: 300,
		x: snappedX,
		y: snappedY,
		index: 0,
		url: url,
		showDescription: false,
		description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'
	}

	setStore("nodes", activeBoardId, (nodes = []) => [...nodes, urlNode])
	updateZIndex(urlNode.id)
	saveChanges()

	return {
		undo() {
			setStore("nodes", activeBoardId, (nodes = []) => nodes.filter((n) => n.id !== urlNode.id))
			saveChanges()
		},
		redo() {
			setStore("nodes", activeBoardId, (nodes = []) => [...nodes, urlNode])
			saveChanges()
		}
	}
}

//? update node colors, fg or bg or strip
const updateNodeColor = (nodeId: string, type: "bg" | "fg" | "strip", color: ColorType) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			let oldValue: any
			switch (type) {
				case "bg":
					oldValue = store.nodes[parentId][index].color
					setStore("nodes", parentId, index, "color", color)
					break
				case "fg":
					oldValue = store.nodes[parentId][index].textColor
					setStore("nodes", parentId, index, "textColor", color)
					break
				case "strip":
					oldValue = store.nodes[parentId][index].top_strip_color
					setStore("nodes", parentId, index, "top_strip_color", color)
					break
			}
			saveChanges()

			return {
				undo() {
					switch (type) {
						case "bg":
							setStore("nodes", parentId, index, "color", oldValue)
							break
						case "fg":
							setStore("nodes", parentId, index, "textColor", oldValue)
							break
						case "strip":
							setStore("nodes", parentId, index, "top_strip_color", oldValue)
							break
					}
					saveChanges()
				},
				redo() {
					switch (type) {
						case "bg":
							setStore("nodes", parentId, index, "color", color)
							break
						case "fg":
							setStore("nodes", parentId, index, "textColor", color)
							break
						case "strip":
							setStore("nodes", parentId, index, "top_strip_color", color)
							break
					}
					saveChanges()
				}
			}
		}
	}
}

const unsetStripColor = () => {
	store.selectedNodes.forEach((nodeId) => {
		const activeBoardId = getActiveBoardId()
		const boardNodes = store.nodes[activeBoardId] ?? []

		const index = boardNodes.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			setStore("nodes", activeBoardId, index, (prev) => ({
				...prev,
				top_strip_color: undefined
			}))
		}
	})

	saveChanges()
}


const updateNodeTitle = (nodeId: string, newValue: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const oldTitle = nodeList[index].title
			if (oldTitle === newValue) return

			setStore("nodes", parentId, index, "title", newValue)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "title", oldTitle)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "title", newValue)
					saveChanges()
				}
			}

			break
		}
	}
}

const updateNodeDesc = (nodeId: string, newValue: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const oldDesc = nodeList[index].description

			setStore("nodes", parentId, index, "description", newValue)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "description", oldDesc)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "description", newValue)
					saveChanges()
				}
			}

			break
		}
	}
}

const updateActivityCounter = (nodeId: string, date: string, newValue: number) => {
	console.log(nodeId, date, newValue)
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			setStore(
				"nodes",
				parentId,
				index,
				"progress",
				date,
				// make go no less than 0
				(prev) => (prev ?? 0) + newValue
			)
			break
		}
	}

	saveChanges()
}


const newFileNode = (path: string, x: number, y: number, type: NodeType) => {
	const activeBoardId = getActiveBoardId()

	//todo: adjust the x and y to scale as well

	let snappedX: number = x,
		snappedY: number = y
	if (store.snapGrid) {
		snappedX = Math.round(x / 10) * 10
		snappedY = Math.round(y / 10) * 10
	}

	const docNode = {
		id: generateNewId(),
		type: type,
		width: 300,
		x: snappedX,
		y: snappedY,
		index: 0,
		path: path,
		description: '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'
	}

	setStore("nodes", activeBoardId, (nodes = []) => [...nodes, docNode])

	saveChanges()
}

function findNodeDeep(parentId: string, targetId: string): { parentId: string; index: number } | null {
	const children = store.nodes[parentId] ?? []

	const index = children.findIndex((n) => n.id === targetId)

	if (index !== -1) {
		return { parentId, index }
	}

	for (const child of children) {
		const result = findNodeDeep(child.id, targetId)
		if (result) {
			return result
		}
	}

	return null
}

const updateBoardStyles = (nodeId: string, value: string, type: "bg" | "grid" | "image") => {
	const activeBoardId = store.activeBoards.at(-2)?.id
	console.log(activeBoardId)
	if (!activeBoardId) return

	const found = findNodeDeep(activeBoardId, nodeId)
	if (!found) return

	const { parentId, index } = found

	let oldValue: string

	console.log(nodeId, value, type)

	const boardNodes = store.nodes[parentId] ?? []

	if (type == "bg") {
		oldValue = boardNodes[index]?.bgColor ?? ""
		setStore("nodes", parentId, index, "bgColor", value)
		//? unsetting bgImage cuz it has priority
		setStore("nodes", parentId, index, "bgImagePath", "")
	} else if (type == "grid") {
		oldValue = boardNodes[index]?.gridColor ?? ""
		setStore("nodes", parentId, index, "gridColor", value)
	} else if (type == "image") {
		oldValue = boardNodes[index]?.bgImagePath ?? ""
		setStore("nodes", parentId, index, "bgImagePath", value)
	}

	saveChanges()

	return {
		undo() {
			if (type == "bg") {
				setStore("nodes", parentId, index, "bgColor", oldValue)
				setStore("nodes", parentId, index, "bgImagePath", "")
			} else if (type == "grid") {
				setStore("nodes", parentId, index, "gridColor", oldValue)
			} else if (type == "image") {
				setStore("nodes", parentId, index, "bgImagePath", oldValue)
			}
			saveChanges()
		},
		redo() {
			if (type == "bg") {
				setStore("nodes", parentId, index, "bgColor", value)
				setStore("nodes", parentId, index, "bgImagePath", "")
			} else if (type == "grid") {
				setStore("nodes", parentId, index, "gridColor", value)
			} else if (type == "image") {
				setStore("nodes", parentId, index, "bgImagePath", value)
			}
			saveChanges()
		}
	}
}


const updateImgPath = (nodeId: string, newPath: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const oldPath = store.nodes[parentId][index].path
			setStore("nodes", parentId, index, "path", newPath)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "path", oldPath)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "path", newPath)
					saveChanges()
				}
			}
		}
	}
}


const tierListAddImg = (nodeId: string, rowId: number, imgPath: string) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const tierList = nodeList[index] as TierList
			console.log(tierList)
			const tierIndex = tierList.tiers.findIndex((t) => t.id === rowId)
			console.log(tierIndex)
			if (tierIndex === -1) return

			const oldPaths = [...tierList.tiers[tierIndex].imgPaths]
			console.log(oldPaths)
			const newPaths = [...oldPaths, imgPath]
			console.log(newPaths)

			const apply = (paths: string[]) => {
				setStore("nodes", parentId, index, "tiers", tierIndex, "imgPaths", paths)
				saveChanges()
			}

			apply(newPaths)

			return {
				undo: () => apply(oldPaths),
				redo: () => apply(newPaths),
			}
		}
	}
}

const clone = <T,>(x: T): T => structuredClone(unwrap(x))

const setTiers = (nodeId: string, tiers: Tier[]) => {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index === -1) continue

		setStore(
			"nodes", parentId, index, "tiers",
			reconcile(tiers, { key: "id" })   // match tiers by id, update in place
		)
		saveChanges()
		return
	}
}

function updateEdge(nodeId: string, patch: Partial<Edge>) {
	const board = store.activeBoards.at(-1)?.id ?? "home"
	setStore("edges", board, (e: Edge) => e.id === nodeId, patch)
	saveChanges()
}


function columnToBoard(nodeId: string) {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index === -1) continue

		setStore("nodes", parentId, index, (oldNode) => ({
			...oldNode,
			type: NodeType.Board,
			icon_path: ""
		}))

		saveChanges()

		return {
			undo() {
				setStore("nodes", parentId, index, (oldNode) => ({
					...oldNode,
					type: NodeType.Column,
					icon_path: null
				}))
				saveChanges()
			},
			redo() {
				setStore("nodes", parentId, index, (oldNode) => ({
					...oldNode,
					type: NodeType.Board,
					icon_path: ""
				}))
				saveChanges()
			}
		}
	}
}


function updateBoardImg(nodeId: string, imgPath: string) {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			setStore("nodes", parentId, index, "img", imgPath)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "img", null)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "img", imgPath)
					saveChanges()
				}
			}
		}
	}
}


function updateBoardIcon(nodeId: string, iconName: string) {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			setStore("nodes", parentId, index, "icon", iconName)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "icon", null)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "icon", iconName)
					saveChanges()
				}
			}
		}
	}
}


function updateTierImgDesc(nodeId: string, newValue: string, tierIndex: number, imgIndex: number) {
	const activeBoardId = getActiveBoardId()
	const boardNodes = store.nodes[activeBoardId] ?? []
	const index = boardNodes.findIndex((n) => n.id === nodeId)
	if (index !== -1) {
		setStore("nodes", activeBoardId, index, "tiers", tierIndex, "imgPaths", imgIndex, "desc", newValue)
	}
	saveChanges()
}






function updateNodeGraph(nodeId: string, newGraph: string) {
	for (const [parentId, nodeList] of Object.entries(store.nodes)) {
		const index = nodeList.findIndex((n) => n.id === nodeId)
		if (index !== -1) {
			const oldGraph = store.nodes[parentId][index].graph
			console.log(oldGraph)
			setStore("nodes", parentId, index, "graph", newGraph)
			saveChanges()

			return {
				undo() {
					setStore("nodes", parentId, index, "graph", null)
					saveChanges()
				},
				redo() {
					setStore("nodes", parentId, index, "graph", newGraph)
					saveChanges()
				}
			}
		}
	}
}


//! very lazy behavior i know
const wrappedUpdateNote = actionsMiddleware(updateNote)
const wrappedToggleTitle = actionsMiddleware(toggleTitle)
const wrappedToggleDesc = actionsMiddleware(toggleDesc)
const wrappedUpdateURL = actionsMiddleware(updateURL)
const wrappedUpdateUrlThumb = actionsMiddleware(updateUrlThumb)
const wrappedUpdateZIndex = actionsMiddleware(updateZIndex)
const wrappedUpdatePosition = actionsMiddleware(updatePosition)
const wrappedIncrementSelectedNodesPositions = actionsMiddleware(incrementSelectedNodesPositions)
const wrappedUpdateChildPosition = actionsMiddleware(updateChildPosition)
const wrappedRemoveNodeById = actionsMiddleware(removeNodeById)
const wrappedRemoveEdgeById = actionsMiddleware(removeEdgeById)
const wrappedAddNode = actionsMiddleware(addNode)
const wrappedGenerateNewId = actionsMiddleware(generateNewId)
const wrappedUpdateNodeWidth = actionsMiddleware(updateNodeWidth)
const wrappedNewNode = actionsMiddleware(newNode)
const wrappedNewEdge = actionsMiddleware(newEdge)
const wrappedUpdateTask = actionsMiddleware(updateTask)
const wrappedUpdateNodeColor = actionsMiddleware(updateNodeColor)
const wrappedChangeToUrlNode = actionsMiddleware(changeToUrlNode)
const wrappedUnsetStripColor = actionsMiddleware(unsetStripColor)
const wrappedUpdateNodeTitle = actionsMiddleware(updateNodeTitle)
const wrappedUpdateNodeDesc = actionsMiddleware(updateNodeDesc)
const wrappedNewImageNode = actionsMiddleware(newImageNode)
const wrappedNewNoteNode = actionsMiddleware(newNoteNode)
const wrappedNewUrlNode = actionsMiddleware(newUrlNode)
const wrappedUpdateActivityCounter = actionsMiddleware(updateActivityCounter)
const wrappedReorderTasks = actionsMiddleware(reorderTasks)
const wrappedNewFileNode = actionsMiddleware(newFileNode)
const wrappedUpdateBoardStyles = actionsMiddleware(updateBoardStyles)
const wrappedUpdateImgPath = actionsMiddleware(updateImgPath)
const wrappedTierListAddImg = actionsMiddleware(tierListAddImg)
const wrappedColumnToBoard = actionsMiddleware(columnToBoard)
const wrappedUpdateBoardImg = actionsMiddleware(updateBoardImg)
const wrappedUpdateBoardIcon = actionsMiddleware(updateBoardIcon)
const wrappedUpdateNodeGraph = actionsMiddleware(updateNodeGraph)



export {
	wrappedUpdateNote as updateNote,
	wrappedToggleTitle as toggleTitle,
	wrappedToggleDesc as toggleDesc,
	wrappedUpdateURL as updateURL,
	wrappedUpdateUrlThumb as updateUrlThumb,
	wrappedUpdateZIndex as updateZIndex,
	wrappedUpdatePosition as updatePosition,
	wrappedIncrementSelectedNodesPositions as incrementSelectedNodesPositions,
	wrappedUpdateChildPosition as updateChildPosition,
	wrappedRemoveNodeById as removeNodeById,
	wrappedRemoveEdgeById as removeEdgeById,
	wrappedAddNode as addNode,
	wrappedGenerateNewId as generateNewId,
	wrappedUpdateNodeWidth as updateNodeWidth,
	wrappedNewNode as newNode,
	wrappedNewEdge as newEdge,
	wrappedUpdateTask as updateTask,
	wrappedUpdateNodeColor as updateNodeColor,
	wrappedChangeToUrlNode as changeToUrlNode,
	wrappedUnsetStripColor as unsetStripColor,
	wrappedUpdateNodeTitle as updateNodeTitle,
	wrappedUpdateNodeDesc as updateNodeDesc,
	wrappedNewImageNode as newImageNode,
	wrappedNewNoteNode as newNoteNode,
	wrappedNewUrlNode as newUrlNode,
	wrappedUpdateActivityCounter as updateActivityCounter,
	wrappedReorderTasks as reorderTasks,
	wrappedNewFileNode as newFileNode,
	wrappedUpdateBoardStyles as updateBoardStyles,
	wrappedUpdateImgPath as updateImgPath,
	wrappedTierListAddImg as tierListAddImg,
	wrappedColumnToBoard as columnToBoard,
	wrappedUpdateBoardImg as updateBoardImg,
	wrappedUpdateBoardIcon as updateBoardIcon,
	wrappedUpdateNodeGraph as updateNodeGraph,

	setTiers, clone, updateEdge, updateMovingPosition,
	getActiveBoardId, findNodeById, findEdgeById, findParentIdByNodeId,
	updateTableFilter, updateTierShowImgDesc, updateTierImgDesc
}
