import { createStore } from "solid-js/store"
import { NodeUnion, Edge } from "../types"
import { createEffect, on, onMount } from "solid-js"

interface Command {
	undo(): void
	redo(): void
}

export const defaultViewportZoom = 1

onMount(async () => {
	const data = await window.api.getSettings();
	setStore("userConfig", data ?? {});

	createEffect(
		on(
			() => [
				store.userConfig.pdfReaderType,
				store.userConfig.youtubeVidCache,
				store.userConfig.cacheUrlData,
				store.userConfig.pdfScale,
				store.userConfig.gridStyle,
				store.userConfig.showNavigation,
				store.userConfig.homeBoardStyle?.bgImagePath,
				store.userConfig.homeBoardStyle?.bgColor,
				store.userConfig.homeBoardStyle?.gridColor,
			],
			async () => {
				await window.api.saveSettings(JSON.parse(JSON.stringify(store.userConfig)));
			},
			{ defer: true }
		)
	);
});

interface UserConfig {
	pdfReaderType: "side" | "modal" | "external"
	youtubeVidCache: boolean //? if set to true, youtube videos will be downloaded
	cacheUrlData: boolean
	pdfScale: number //? for pdf reader clarity, 1 is blurry 1.5 is decent any more takes very long to laod
	gridStyle: "dots" | "grid"
	showNavigation: boolean
	homeBoardStyle: {
		bgImagePath?: string
		bgColor?: string
		gridColor?: string
	}
}

interface GlobalStore {
	//? no board id is "home"
	//? < board nodeID, nodes>
	nodes: Record<string, NodeUnion[]>
	edges: Record<string, Edge[]>

	panZoom: number | null
	snapGrid: [number, number] | null

	activeBoards: { title: string; id: string }[]
	oldActiveBoards: { title: string; id: string }[]
	activeSidebar: "nodes" | "nodeStyles" | "edgeStyles"
	showColorMenu: boolean
	showStorageMenu: boolean

	selectedEdge: string | null

	activeTags: string[] // has all active nodes like strong, p, h1 .....

	dragThreshold: number
	dragging: NodeUnion["id"] | null
	// todo: reset when changing workspace
	selectedNodes: Set<string> // node id

	copiedNodes: NodeUnion[]

	viewport: {
		x: number
		y: number
		width: number
		height: number
		scale: number
	}

	arrowLines: Map<String, any[]>

	// each action is put here
	// actionsHistory: Actions[];
	// each undo action is put here for redo (ctrl+y) when new actions are added to actions ARRAY, undoneActions is emptied
	//
	// undoneActions: Actions[];
	actionsHistory: Command[]
	historyPointer: number

	settingsModal: boolean
	contextMenuModal: boolean
	searchModal: boolean

	pdfFile: String | null

	userConfig: UserConfig

	nodeViewerNodeId: string

	textFocused: boolean
}

const [store, setStore] = createStore<GlobalStore>({
	nodes: {},
	edges: {},

	panZoom: null,
	snapGrid: [10, 10],

	activeBoards: [{ title: "home", id: "home" }],
	oldActiveBoards: [],
	activeSidebar: "nodes",
	showColorMenu: false,
	showStorageMenu: false,

	selectedEdge: null,

	activeTags: [],

	dragThreshold: 5,
	dragging: null,
	selectedNodes: new Set([]),

	copiedNodes: [],

	viewport: {
		x: 0,
		y: 0,
		width: 4000, // 4000 to make sure to target most resolutions like 4k
		height: 4000,
		scale: defaultViewportZoom
	},

	arrowLines: new Map<string, any[]>(),

	actionsHistory: [],
	historyPointer: -1,

	settingsModal: false,
	contextMenuModal: false,
	searchModal: false,


	pdfFile: null,

	//TODO: later read these from config file, and save changes
	//TODO: create effect: when this part changes save changes to settings.json
	userConfig: {
		pdfReaderType: "modal",
		youtubeVidCache: true,
		cacheUrlData: true,
		//? the quality of rendered pdfs too low the pdf is blurry, too high and the pdf becomes over sharp and pxielated
		pdfScale: 1.5,
		gridStyle: "grid",
		showNavigation: false,
		homeBoardStyle: {
			bgImagePath: "",
			bgColor: "",
			gridColor: ""
		}
	},

	nodeViewerNodeId: "",

	textFocused: false
})

export { store, setStore }
