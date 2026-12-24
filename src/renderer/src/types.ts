type RGB = `rgb(${number}, ${number}, ${number})`
type RGBA = `rgba(${number}, ${number}, ${number}, ${number})`
type HEX = `#${string}`
type ColorType = RGB | RGBA | HEX

interface Payload {
	files: {
		name: string
		data: Uint8Array
	}[]
	position: { x: number; y: number }
}

type Task = { text: string; check: boolean; nestLevel: number }
type Tier = {
	id: number;
	tier: string;
	color: string;
	imgPaths: { path: string, desc: string }[]; //? image paths
};

enum NodeType {
	Note = "Note",
	Comment = "Comment",
	Todo = "Todo",
	Table = "Table",
	Url = "Url",
	Activity = "Activity",
	TierList = "TierList",

	Arrow = "Arrow",
	Board = "Board",
	Column = "Column",

	Code = "Code",
	Document = "Document",
	Video = "Video",
	Audio = "Audio",
	Upload = "Upload",

	Drawing = "Drawing",
	Sketch = "Sketch",
	Color = "Color",
	Image = "Image",

	Mermaid = "Mermaid",

	Reference = "Reference"
}

interface BaseNode {
	id: string
	type: NodeType
}

interface Node extends BaseNode {
	x: number
	y: number
	//? can be decided by the user
	width?: number
	//? height depends on content shouldnt be user controlled
	//height?: number;
	color?: ColorType
	textColor?: ColorType
	top_strip_color?: ColorType
	zIndex?: number
}

interface ChildNode extends BaseNode {
	id: string
	type: NodeType
	index: number
	color?: ColorType
}

interface Note extends Node, ChildNode {
	text: string // rich text maybe json
}

interface Comment extends Node, ChildNode {
	comment: string
}

interface Url extends Node, ChildNode {
	url: string
	showDescription: boolean
	description: string
	thumbnailImg?: string
}
interface Todo extends Node, ChildNode {
	title?: string
	showTitle: boolean
	// [ ] text
	// [x] text
	tasks: Task[]
}

////////////////////////////////////////////////

type Badge = {
	id: string
	label: string
	color: ColorType
}

enum ColumnType {
	String = "String",
	Number = "Number",
	Boolean = "Boolean",
	Date = "Date",
	Badge = "Badge"
}
// can add more in the future
interface ColumnSchema {
	key: string
	title: string
	typeDef: ColumnType
}

export type CellValueMap = {
	[ColumnType.String]: string
	[ColumnType.Number]: number | null
	[ColumnType.Boolean]: boolean
	[ColumnType.Date]: string | null   // ISO string, easy to serialize
	[ColumnType.Badge]: string[]       // badge ids, resolved via BadgeRegistry
}
export type CellValue = CellValueMap[ColumnType]
export type Row = Record<string, CellValue>

interface Table extends Node, ChildNode {
	cols: ColumnSchema[]
	rows: Row[]
	showDescription: boolean
	description?: string
	showTitle: boolean
	title?: string
	filter: boolean
	rowsPerPage: number
	activePage: number
}
////////////////////////////////////////////////

interface Column extends Node, ChildNode {
	title: string
}

interface Color extends Node, ChildNode {
	colorValue: ColorType
	showDescription: boolean
	description?: string
}

interface Board extends Node, ChildNode {
	title: string
	icon?: string
	img?: string
	bgImagePath?: string
	bgColor?: ColorType
	gridColor?: ColorType
}
interface Image extends Node, ChildNode {
	path: string
	showDescription: boolean
	description?: string
}
interface Activity extends Node, ChildNode {
	//TODO: figure me out
	title: string
	desciption: string
	//? key string is for the date yyyy-mm-dd
	// ! pain in the ass to implment it to handle other date formats
	progress: Record<string, number>
}
interface TierList extends Node, ChildNode {
	title: string
	description: string
	showTitle: boolean
	showDescription: boolean
	tiers: Tier[]
	showImgDesc: boolean
}
interface Reference extends Node, ChildNode {
	original_node: string
}

interface Arrow extends Node, ChildNode { }
interface Code extends Node, ChildNode { }
interface Upload extends Node, ChildNode { }
interface Drawing extends Node, ChildNode { }
interface Sketch extends Node, ChildNode { }
interface Document extends Node, ChildNode {
	path: string
	title?: string
	showDescription: boolean
	description?: string
}
interface Video extends Node, ChildNode {
	path: string
	title?: string
	showDescription: boolean
	description?: string
}
interface Audio extends Node, ChildNode {
	path: string
	title?: string
	showDescription: boolean
	description?: string
}


interface Mermaid extends Node, ChildNode {
	graph: string
	title: string
	description: string
	showTitle: boolean
	showDescription: boolean
}

////////////////////////////////////////////////

enum EdgeType {
	straight = "straight",
	arc = "arc",
	fluid = "fluid",
	magnet = "magnet",
	grid = "grid"
}

interface Edge {
	id: string
	srcNodeId: string
	distNodeId: string
	srcPoint?: { x: number; y: number }
	distPoint?: { x: number; y: number }
	color?: string // default foreground
	stroke?: number // default 2
	label?: string // default none
	style?: string // solid, dashed ...., default solid
	type?: EdgeType // straight, bezier, step curved >>>> default bezier
	srcArrowHead?: string // default none
	DistArrowHead?: string // default normal arrow head
}
// interface BezierEdge extends BaseEdge {
//   // type: EdgeType.Bezier;
//   curvature?: number;
// }
// interface StraightEdge extends BaseEdge {
//   // type: EdgeType.Straight;
//   sharpness?: number;
// }
// interface StepEdge extends BaseEdge {
//   // type: EdgeType.Step;
//   stepDirection?: "horizontal" | "vertical";
// }
// type Edge = BezierEdge | StraightEdge | StepEdge;

////////////////////////////////////////////////

type NodeUnion = Note | Comment | Todo | Table | Url | Activity | Arrow | Board | Column | Code | Document | Video | Audio | Upload | Drawing | Sketch | Color | Image | Mermaid | Reference

export { NodeType, ColumnType, EdgeType }
export type {
	Node,
	ChildNode,
	Note,
	Comment,
	Url,
	Todo,
	Table,
	Column,
	NodeUnion,
	Task,
	Board,
	Image,
	Badge,
	ColumnSchema,
	Color,
	Activity,
	TierList,
	ColorType,
	Edge,
	Payload,
	Document,
	Video,
	Audio,
	Tier,
	Mermaid,
	Reference
}

/*
type ColumnType =
  | { type: "string" }
  | { type: "text" }
  | { type: "number" }
  | { type: "boolean" }
  | { type: "currency" }
  | { type: "percentage" }
  | { type: "date" }
  | { type: "time" }
  | { type: "datetime" }
  | { type: "duration" }
  | { type: "email" }
  | { type: "url" }
  | { type: "phone" }
  | { type: "color" }
  | { type: "image" }
  | { type: "file" }
  | { type: "rating"; max: number } // e.g. 5-star or 10-scale
  | { type: "status"; options: string[] }
  | { type: "label"; options: string[] }
  | { type: "priority"; options: string[] }
  | { type: "select"; options: string[] }
  | { type: "multiselect"; options: string[] }
  | { type: "user"; users: string[] } // or object references
  | { type: "reference"; table: string } // link to another table
  | { type: "formula"; expression: string };
*/
