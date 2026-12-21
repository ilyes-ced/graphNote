import { For, Match, Show, Switch, createMemo, createSignal, onCleanup } from "solid-js"
import { ColumnType, Row, Table } from "../../types"
import EditableTitle from "./EditableTitle"
import TableRow from "./table/TableRow"
import Editor from "./Editor"
import { TbOutlineArrowsSort } from 'solid-icons/tb'
import { AiOutlineLeft, AiOutlineDoubleLeft, AiOutlineRight, AiOutlineDoubleRight } from 'solid-icons/ai'
import { Checkbox } from "./Todo"
import { deselectAllRows, selectAllRows, sortColumn } from "../../shared/update/table"

type NewType = Table & {
	is_child?: boolean
}

type TableProps = NewType

export type Column = {
	key: string
	title: string
	typeDef: string
}

export default function TableComponent(node: TableProps) {
	// null = auto-sized by content; array = user has resized, widths are frozen
	const [widths, setWidths] = createSignal<number[] | null>(null)

	// per-column minimum widths, captured when the first drag starts
	let minWidths: number[] = []

	let startX = 0
	let startWidth = 0
	let activeCol = -1

	const startResize = (e: MouseEvent, index: number) => {
		e.preventDefault() // avoid text selection while dragging

		const th = (e.currentTarget as HTMLElement).parentElement as HTMLElement
		const row = th.parentElement as HTMLElement

		// On first drag, freeze every column at its current auto-computed width
		if (!widths()) {
			const natural = Array.from(row.children).map((c) => (c as HTMLElement).offsetWidth)
			// non-string columns can never go below their content width; strings can clip
			minWidths = natural.map((w, i) => (node.cols[i].typeDef === ColumnType.String ? 60 : w))
			setWidths(natural)
		}

		startX = e.clientX
		startWidth = widths()![index]
		activeCol = index

		window.addEventListener("mousemove", onMouseMove)
		window.addEventListener("mouseup", stopResize)
	}

	const onMouseMove = (e: MouseEvent) => {
		if (activeCol === -1) return
		const diff = e.clientX - startX
		setWidths((prev) => {
			const next = [...prev!]
			next[activeCol] = Math.max(minWidths[activeCol], startWidth + diff)
			return next
		})
	}

	const stopResize = () => {
		activeCol = -1
		window.removeEventListener("mousemove", onMouseMove)
		window.removeEventListener("mouseup", stopResize)
	}

	// double-click a handle to go back to content-based sizing
	const resetWidths = () => setWidths(null)

	onCleanup(stopResize)

	return (
		<div class="overflow-x-auto">
			<Show when={node.showTitle}>
				<div class="p-2 text-2xl font-bold">
					<EditableTitle nodeId={node.id} title={node.title || ""} />
				</div>
			</Show>

			<table
				class="border-collapse"
				classList={{ "table-auto w-max": !widths(), "table-fixed": !!widths() }}
				style={widths() ? { width: `${widths()!.reduce((a, b) => a + b, 0)}px` } : undefined}
			>
				<Show when={widths()}>
					{(w) => (
						<colgroup>
							<For each={w()}>{(width) => <col style={{ width: `${width}px` }} />}</For>
						</colgroup>
					)}
				</Show>

				<thead>
					<TableHead nodeId={node.id} cols={node.cols} rows={node.rows} startResize={startResize} resetWidths={resetWidths} filter={node.filter} />
				</thead>
				<tbody>
					<TableBody nodeId={node.id} rows={node.rows} cols={node.cols} /><tr class="border-2 border-card bg-background">
						<td colSpan={node.cols.length + 2} class="">
							<button
								class="w-full px-2 py-1 outline-none hover:bg-accent transition-colors text-center cursor-pointer"
								onClick={() => { }}
							>
								+ add a row
							</button>
						</td>
					</tr>
				</tbody>
			</table>

			<div class="w-full border-2 border-t-0 border-card transition-colors text-center cursor-pointer flex justify-between">
				<div class="flex items-center space-x-1">
					<button
						class="px-4 py-2 outline-none bg-background hover:bg-accent transition-colors text-center cursor-pointer"
						onClick={() => { }}
					>
						<AiOutlineLeft />
					</button>
					<button
						class="px-4 py-2 outline-none bg-background hover:bg-accent transition-colors text-center cursor-pointer"
						onClick={() => { }}
					>
						<AiOutlineDoubleLeft />
					</button>
					<div class="px-4 h-full flex items-center">page X of Y</div>
					<button
						class="px-4 py-2 outline-none bg-background hover:bg-accent transition-colors text-center cursor-pointer"
						onClick={() => { }}
					>
						<AiOutlineRight />
					</button>
					<button
						class="px-4 py-2 outline-none bg-background hover:bg-accent transition-colors text-center cursor-pointer"
						onClick={() => { }}
					>
						<AiOutlineDoubleRight />
					</button>
				</div>


				<div class="flex items-center space-x-4">
					<span class="h-full flex items-center">go to page:</span>
					<input type="number" value={1} class="outline-none bg-background h-full px-4 w-20" />
					<select name="" id="" class="bg-background h-full">
						<option>test33</option>
						<option>test22</option>
						<option>test11</option>
						<option>test00</option>
					</select>
				</div>
			</div>

			<Show when={node.showDescription}>
				<Editor
					id={node.id}
					desc={node.description ?? '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'}
				/>
			</Show>
		</div >
	)
}

const TableHead = (props: {
	nodeId: string,
	cols: Column[]
	rows: Row[]
	startResize: (e: MouseEvent, index: number) => void
	resetWidths: () => void
	filter: boolean
}) => {
	const [order, setOrder] = createSignal<"asc" | "desc" | null>(null)
	const [orderColKey, setOrderColKey] = createSignal<string>("")

	const allChecked = createMemo(
		() => props.rows.length > 0 && props.rows.every((r) => r.checked)
	)
	const toggleAll = () => {
		const command = allChecked()
			? deselectAllRows(props.nodeId)
			: selectAllRows(props.nodeId)
		// push `command` onto your undo history here, or maybe not 
	}

	return (
		<tr class="">
			<th class="relative whitespace-nowrap border-2 border-card bg-background text-left px-2 py-1">
				<Checkbox checked={allChecked()} onToggle={toggleAll} />
			</th>

			<For each={props.cols}>
				{(col, index) => (
					<th class="relative whitespace-nowrap border-2 border-card bg-background text-left px-2 py-1">
						<div class="flex flex-col">
							<div class="flex items-stretch justify-between">
								<div
									class="px-2 hover:bg-card cursor-pointer"
									onClick={() => {
										//TODO: here we can change the type of the column 
									}}
								>{col.title}</div>
								<button
									class="flex items-center px-2 hover:bg-card cursor-pointer ml-2"
									onClick={() => {
										//TODO:  set  the col order
										if (order() === "asc") {
											sortColumn(props.nodeId, col.key, "desc")
											setOrder("desc")
										} else if (order() === "desc") {
											sortColumn(props.nodeId, col.key, "asc")
											setOrder("asc")
										} else {
											sortColumn(props.nodeId, col.key, "desc")
											setOrder("desc")
										}
										setOrderColKey(col.key)
									}}
								>
									<Show when={orderColKey() === col.key}>
										<span class="text-sm opacity-20 pr-1 h-full flex items-end">{order()}</span>
									</Show>
									<TbOutlineArrowsSort />
								</button>
							</div>
							{//TODO: make this enabled from the sidebar
							}
							<Show when={props.filter}>
								<Switch>
									<Match when={col.typeDef === ColumnType.String}>
										<input type="text" placeholder="Filter" class="px-2 w-0 min-w-full box-border outline-none border-b-2 border-primary" />
									</Match>
									<Match when={col.typeDef === ColumnType.Number}>
										<div class="w-0 min-w-full space-x-1">
											<input type="number" placeholder="Min" class="=[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none w-1/2 text-center box-border outline-none border-b-2 border-primary" />
											<input type="number" placeholder="Max" class="=[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none w-1/2 text-center box-border outline-none border-b-2 border-primary" />
										</div>

									</Match>
									<Match when={col.typeDef === ColumnType.Boolean}>
										<div class="flex items-center gap-2">
											<Checkbox checked={false} onToggle={(checked) => { }} />
											<span class="text-sm font-light">True</span>
											<Checkbox checked={false} onToggle={(checked) => { }} />
											<span class="text-sm font-light">False</span>

										</div>
									</Match>
									<Match when={col.typeDef === ColumnType.Date}>

									</Match>
									<Match when={col.typeDef === ColumnType.Badge}>

									</Match>
								</Switch>
							</Show>
						</div>

						{/* resize handle (double-click to reset) */}
						<div
							class="col_resize_handle absolute right-0 top-0 h-full w-2 cursor-col-resize transition-colors hover:bg-primary"
							onMouseDown={(e) => props.startResize(e, index())}
							onDblClick={props.resetWidths}
						/>
					</th>
				)}
			</For>

			<th class="relative whitespace-nowrap border-2 border-card bg-background text-left px-2 py-1">
				<button
					class="w-full px-2 py-1 outline-none hover:bg-card transition-colors text-center cursor-pointer"
					onClick={() => {
						//TODO: add row
					}}
				>
					+ Row
				</button>
			</th>
		</tr >
	)
}

const TableBody = (props: { nodeId: string, rows: Row[]; cols: Column[] }) => {
	return <For each={props.rows}>{(row, index) => <TableRow nodeId={props.nodeId} index={index()} row={row} cols={props.cols} />}</For>
}
