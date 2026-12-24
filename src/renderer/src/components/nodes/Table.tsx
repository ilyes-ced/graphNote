import { For, Match, Show, Switch, createEffect, createMemo, createSignal, onCleanup } from "solid-js"
import { ColumnSchema, ColumnType, Row, Table } from "../../types"
import EditableTitle from "./EditableTitle"
import TableRow from "./table/TableRow"
import Editor from "./Editor"
import { TbOutlineArrowsSort } from 'solid-icons/tb'
import { AiOutlineLeft, AiOutlineDoubleLeft, AiOutlineRight, AiOutlineDoubleRight } from 'solid-icons/ai'
import { Checkbox } from "./Todo"
import { changeColumnType, createColumn, createRow, deleteColumn, deselectAllRows, getPageCount, renameColumn, selectAllRows, setActivePage, setRowsPerPage, sortColumn } from "../../shared/update/table"
import { Portal } from "solid-js/web"
import { RiSystemDeleteBin6Line } from "solid-icons/ri"

type NewType = Table & {
	is_child?: boolean
}

type TableProps = NewType



export default function TableComponent(node: TableProps) {
	// null = auto-sized by content; array = user has resized, widths are frozen
	const [widths, setWidths] = createSignal<number[] | null>(null)
	const [value, setValue] = createSignal(node.rowsPerPage); // numeric default
	const options = [5, 10, 15, 20, 25, 50];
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
	const pageBtn =
		"px-4 py-2 outline-none bg-background hover:bg-accent transition-colors text-center cursor-pointer " +
		"disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-background"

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
					<TableBody nodeId={node.id} rows={node.rows} cols={node.cols} rowsPerPage={node.rowsPerPage} activePage={node.activePage} /><tr class="border-2 border-card bg-background">
						<td colSpan={node.cols.length + 2} class="">
							<button
								class="w-full px-2 py-1 outline-none hover:bg-accent transition-colors text-center cursor-pointer"
								onClick={() => {
									createRow(node.id)
									setActivePage(node.id, getPageCount(node))
								}}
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
						class={pageBtn}
						disabled={node.activePage <= 1}
						onClick={() => setActivePage(node.id, 1)}
					>
						<AiOutlineDoubleLeft />
					</button>
					<button
						class={pageBtn}
						disabled={node.activePage <= 1}
						onClick={() => setActivePage(node.id, node.activePage - 1)}
					>
						<AiOutlineLeft />
					</button>

					<div class="px-4 h-full flex items-center">
						page {node.activePage} of {getPageCount(node)}
					</div>

					<button
						class={pageBtn}
						disabled={node.activePage >= getPageCount(node)}
						onClick={() => setActivePage(node.id, node.activePage + 1)}
					>
						<AiOutlineRight />
					</button>

					<button
						class={pageBtn}
						disabled={node.activePage >= getPageCount(node)}
						onClick={() => setActivePage(node.id, getPageCount(node))}
					>
						<AiOutlineDoubleRight />
					</button>
				</div>


				<div class="flex items-center space-x-4">
					<span class="h-full flex items-center">Number of Rows:</span>
					<select class="bg-background h-full px-2" onChange={(e) => {
						setValue(Number(e.currentTarget.value))
						setRowsPerPage(node.id, Number(e.currentTarget.value))
					}}>
						<For each={options}>
							{(n) => (
								<option value={n} selected={n === value()}>
									{n}
								</option>
							)}
						</For>
					</select>
					{/*
						<span class="h-full flex items-center">Page:</span>
						<select class="bg-background h-full px-2" onChange={(e) => {
							setValue(Number(e.currentTarget.value))
							setActivePage(node.id, Number(e.currentTarget.value))
						}}>
							<For each={Array.from({ length: Math.ceil(node.rows.length / node.rowsPerPage) }, (_, i) => i + 1)}>
								{(n) => (
									<option value={n} >
										{n}
									</option>
								)}
							</For>
						</select>
					*/}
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
	cols: ColumnSchema[]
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



	const [open, setOpen] = createSignal(false)
	const [mousePos, setMousePos] = createSignal({ x: 0, y: 0 })
	let modalRef: HTMLDivElement | undefined
	let activeColKey: string
	let activeColTitle: String
	let activeColType: ColumnType

	createEffect(() => {
		if (!open()) return

		const onPointerDown = (e: PointerEvent) => {
			// ignore clicks inside the modal
			if (modalRef && !modalRef.contains(e.target as Node)) {
				setOpen(false)
			}
		}
		const onKeyDown = (e: KeyboardEvent) => {
			if (e.key === "Escape") setOpen(false)
		}

		document.addEventListener("pointerdown", onPointerDown)
		document.addEventListener("keydown", onKeyDown)

		onCleanup(() => {
			document.removeEventListener("pointerdown", onPointerDown)
			document.removeEventListener("keydown", onKeyDown)
		})
	})


	const ColTypeModal = () => {
		const types: { title: string, func: Function }[] = [
			{ title: "String", func: () => { setOpen(false); changeColumnType(props.nodeId, activeColKey, ColumnType.String) } },
			{ title: "Number", func: () => { setOpen(false); changeColumnType(props.nodeId, activeColKey, ColumnType.Number) } },
			{ title: "Boolean", func: () => { setOpen(false); changeColumnType(props.nodeId, activeColKey, ColumnType.Boolean) } },
			{ title: "Date", func: () => { setOpen(false); changeColumnType(props.nodeId, activeColKey, ColumnType.Date) } },
			{ title: "Badge", func: () => { setOpen(false); changeColumnType(props.nodeId, activeColKey, ColumnType.Badge) } },
		]
		return (
			<Portal>
				<div
					ref={modalRef}
					class="table_badge_modal fixed z-50 border-2 border-border bg-background p-2 [box-shadow:5px_5px_var(--color-primary)] w-30"
					style={{
						top: `${mousePos().y}px`,
						left: `${mousePos().x}px`,
					}}
				>

					<div class="text-lg font-extrabold">Title:</div>
					<input value={activeColTitle} type="text" placeholder="Filter" class="px-2 w-0 min-w-full box-border outline-none border-b-2 border-primary" onKeyDown={(e) => {
						if (e.key === "Enter") {
							//TODO rename col 
							renameColumn(props.nodeId, activeColKey, e.currentTarget.value)
							setOpen(false)
						}
					}} />

					<div class="text-lg font-extrabold">Type:</div>
					<div class="flex flex-wrap">
						<For each={types}>
							{(type) => (
								<button
									class="w-full p-2 text-left hover:bg-card flex flex-wrap gap-3 cursor-pointer"
									onclick={() => type.func()}
								>
									{type.title}
								</button>
							)}
						</For>


						<button
							class="w-full p-2 text-left hover:bg-card flex flex-wrap gap-3 cursor-pointer justify-center items-center"
							onclick={() => {
								deleteColumn(props.nodeId, activeColKey)
								setOpen(false)
							}}
						>
							<RiSystemDeleteBin6Line class="text-red-400" />
						</button>
					</div>

				</div>
			</Portal>
		)
	}

	return (
		<tr class="">
			<Show when={open()}>
				<ColTypeModal />
			</Show>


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
									onClick={(e: MouseEvent) => {
										activeColKey = col.key
										activeColTitle = col.title
										activeColType = col.typeDef
										setMousePos({ x: e.clientX, y: e.clientY })
										setOpen(true)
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
						//TODO: later show a modal with the col title and type
						createColumn(props.nodeId, "test", ColumnType.String)
					}}
				>
					+ Col
				</button>
			</th>
		</tr >
	)
}

const TableBody = (props: { nodeId: string, rows: Row[]; cols: ColumnSchema[], rowsPerPage: number, activePage: number }) => {
	const start = () => (props.activePage - 1) * props.rowsPerPage;
	const visibleRows = () => props.rows.slice(start(), start() + props.rowsPerPage);

	return (
		<For each={visibleRows()}>
			{(row, index) => (
				<TableRow
					nodeId={props.nodeId}
					index={start() + index()}
					row={row}
					cols={props.cols}
				/>
			)}
		</For>
	);
}
