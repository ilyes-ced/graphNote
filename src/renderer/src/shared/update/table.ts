import { unwrap } from "solid-js/store"
import { getActiveBoardId } from "../update";
import { CellValue, ColumnSchema, ColumnType, Row, Table } from "../../types";
import { setStore, store } from "../store";
import { saveChanges } from "../utils";

// ---------------------------------------------------------------------------
// Assumed to exist in your store module (same ones newNode uses):
//   store, setStore, getActiveBoardId, saveChanges
// and your types: Table, Row, CellValue, ColumnSchema, ColumnType
// ---------------------------------------------------------------------------

type Command = { undo(): void; redo(): void }
const NOOP: Command = { undo() { }, redo() { } }

// ───────────────────────────── helpers ─────────────────────────────

/** deep, non reactive copy so undo snapshots never alias live store data */
const snapshot = <T>(v: T): T => structuredClone(unwrap(v))

const isTable = (n: any, id: string): n is Table => n.id === id

const getTable = (boardId: string, nodeId: string): Table | undefined =>
    store.nodes[boardId]?.find((n) => n.id === nodeId) as Table | undefined

/** shallow-merge a patch into the table node (Solid merges objects on function setters) */
const patchTable = (boardId: string, nodeId: string, patch: Partial<Table>) => {
    ; (setStore as any)("nodes", boardId, (n: any) => n.id === nodeId, patch)
}

/** fine-grained write of a single cell (keeps Solid reactivity per-cell) */
const writeCell = (boardId: string, nodeId: string, rowIndex: number, key: string, value: CellValue) => {
    ; (setStore as any)("nodes", boardId, (n: any) => n.id === nodeId, "rows", rowIndex, key, value)
}

const defaultValueFor = (type: ColumnType): CellValue => {
    switch (type) {
        case ColumnType.String: return ""
        case ColumnType.Number: return null
        case ColumnType.Boolean: return false
        case ColumnType.Date: return null
        case ColumnType.Badge: return []
    }
}

const makeRow = (cols: ColumnSchema[]): Row => {
    const row: Row = { checked: false }
    for (const c of cols) row[c.key] = defaultValueFor(c.typeDef)
    return row
}

/** "Hire date" -> "hire_date", guaranteed unique among existing keys */
const makeColumnKey = (title: string, cols: ColumnSchema[]) => {
    const base = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "column"
    const taken = new Set([...cols.map((c) => c.key), "checked"])
    let key = base
    let i = 2
    while (taken.has(key)) key = `${base}_${i++}`
    return key
}

/** structural changes replace whole arrays: before/after are plain snapshots */
const commit = (boardId: string, nodeId: string, before: Partial<Table>, after: Partial<Table>): Command => {
    patchTable(boardId, nodeId, after)
    saveChanges()
    return {
        undo() {
            patchTable(boardId, nodeId, snapshot(before))
            saveChanges()
        },
        redo() {
            patchTable(boardId, nodeId, snapshot(after))
            saveChanges()
        },
    }
}

// NOTE: every rowIndex below is the index in table.rows (the FULL array),
// not the index inside the current page. Convert in the UI:
//   realIndex = (activePage - 1) * rowPerPage + indexOnPage

// ───────────────────────────── selection ─────────────────────────────

/** select or deselect ONE row */
export const setRowChecked = (nodeId: string, rowIndex: number, checked: boolean): Command => {
    console.log("fffffffffffffffffffffffffffffffffffff")
    console.log("fffffffffffffffffffffffffffffffffffff")
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    const row = table?.rows[rowIndex]
    console.log("fffffffffffffffffffffffffffffffffffff")
    console.log(nodeId, rowIndex, checked)
    console.log(row)
    if (!row || !!row.checked === checked) return NOOP
    console.log("fffffffffffffffffffffffffffffffffffff")

    const set = (value: boolean) => {
        writeCell(boardId, nodeId, rowIndex, "checked", value)
        saveChanges()
    }
    console.log("fffffffffffffffffffffffffffffffffffff")
    console.log(checked)

    set(checked)

    return {
        undo: () => set(!checked),
        redo: () => set(checked),
    }
}

const setAllChecked = (nodeId: string, checked: boolean): Command => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    if (!table) return NOOP

    // remember exactly which rows were checked so undo restores a mixed selection
    const before = table.rows.map((r) => !!r.checked)
    if (before.every((b) => b === checked)) return NOOP

    const apply = (flags: boolean[]) => {
        patchTable(boardId, nodeId, {
            rows: getTable(boardId, nodeId)!.rows.map((r, i) => ({ ...r, checked: flags[i] ?? false })),
        })
        saveChanges()
    }
    apply(before.map(() => checked))

    return {
        undo: () => apply(before),
        redo: () => apply(before.map(() => checked)),
    }
}

/** header checkbox -> check every row */
export const selectAllRows = (nodeId: string) => setAllChecked(nodeId, true)

/** header checkbox -> uncheck every row */
export const deselectAllRows = (nodeId: string) => setAllChecked(nodeId, false)

// ───────────────────────────── sorting ─────────────────────────────

/**
 * Sort rows by a column. Empty values (null / "" / []) always go last.
 * Badge columns sort by label, pass a resolver that maps badge id -> label
 * (e.g. id => badgeRegistry[id]?.label ?? id).
 */
export const sortColumn = (
    nodeId: string,
    key: string,
    direction: "asc" | "desc",
    resolveBadgeLabel: (id: string) => string = (id) => id
): Command => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    const col = table?.cols.find((c) => c.key === key)
    if (!table || !col) return NOOP

    const isEmpty = (v: CellValue) =>
        v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0)

    const comparable = (v: CellValue): string | number => {
        switch (col.typeDef) {
            case ColumnType.Badge: return (v as string[]).map(resolveBadgeLabel).join(", ").toLowerCase()
            case ColumnType.Boolean: return v ? 1 : 0
            case ColumnType.String: return (v as string).toLowerCase()
            default: return v as string | number // Number, Date (ISO sorts lexicographically)
        }
    }

    const sign = direction === "asc" ? 1 : -1
    const before = snapshot(table.rows)

    // Array.prototype.sort is stable, so ties keep their previous relative order
    const after = snapshot(table.rows).sort((a: { [x: string]: string | number | boolean | string[] | null; }, b: { [x: string]: string | number | boolean | string[] | null; }) => {
        const ea = isEmpty(a[key]), eb = isEmpty(b[key])
        if (ea && eb) return 0
        if (ea) return 1      // empties last regardless of direction
        if (eb) return -1
        const va = comparable(a[key]), vb = comparable(b[key])
        if (typeof va === "string" && typeof vb === "string") return sign * va.localeCompare(vb)
        return sign * ((va as number) - (vb as number))
    })

    return commit(boardId, nodeId, { rows: before }, { rows: after })
}

// ───────────────────────────── cells ─────────────────────────────

/**
 * Update the content of one cell. The value must match the column type:
 *   String -> string | Number -> number|null | Boolean -> boolean
 *   Date -> ISO string|null | Badge -> string[] (badge ids)
 * Call this on blur / change, NOT on every keystroke, otherwise undo
 * will have one entry per character.
 */
export const updateCell = (nodeId: string, rowIndex: number, key: string, value: CellValue): Command => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    const row = table?.rows[rowIndex]
    if (!row || !table!.cols.some((c: { key: string; }) => c.key === key)) return NOOP

    const oldValue = snapshot(row[key])
    const newValue = snapshot(value)
    if (JSON.stringify(oldValue) === JSON.stringify(newValue)) return NOOP

    const set = (v: CellValue) => {
        writeCell(boardId, nodeId, rowIndex, key, snapshot(v))
        saveChanges()
    }
    set(newValue)

    return {
        undo: () => set(oldValue),
        redo: () => set(newValue),
    }
}

// ───────────────────────────── rows ─────────────────────────────

/** append a new empty row (or insert it at `atIndex`) */
export const createRow = (nodeId: string, atIndex?: number): Command => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    if (!table) return NOOP

    const index = Math.min(Math.max(atIndex ?? table.rows.length, 0), table.rows.length)
    const row = makeRow(table.cols)

    const insert = () => {
        const t = getTable(boardId, nodeId)!
        const rows = [...t.rows]
        rows.splice(index, 0, snapshot(row))
        patchTable(boardId, nodeId, { rows })
        saveChanges()
    }
    const remove = () => {
        const t = getTable(boardId, nodeId)!
        patchTable(boardId, nodeId, { rows: t.rows.filter((_, i) => i !== index) })
        saveChanges()
    }
    insert()

    return { undo: remove, redo: insert }
}

/**
 * Delete one row. If the deletion leaves the active page past the end
 * (e.g. you deleted the only row of the last page) we step back one page.
 */
export const deleteRow = (nodeId: string, rowIndex: number): Command => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    if (!table || !table.rows[rowIndex]) return NOOP

    const removed = snapshot(table.rows[rowIndex])
    const previousPage = table.activePage

    const remove = () => {
        const t = getTable(boardId, nodeId)!
        const rows = t.rows.filter((_, i) => i !== rowIndex)
        const lastPage = Math.max(1, Math.ceil(rows.length / t.rowPerPage))
        patchTable(boardId, nodeId, { rows, activePage: Math.min(t.activePage, lastPage) })
        saveChanges()
    }
    const restore = () => {
        const t = getTable(boardId, nodeId)!
        const rows = [...t.rows]
        rows.splice(rowIndex, 0, snapshot(removed))
        patchTable(boardId, nodeId, { rows, activePage: previousPage })
        saveChanges()
    }
    remove()

    return { undo: restore, redo: remove }
}

// ───────────────────────────── columns ─────────────────────────────

/** append a new column, every existing row gets the default value for its type */
export const createColumn = (
    nodeId: string,
    title: string,
    typeDef: ColumnType = ColumnType.String
): Command & { key: string } => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    if (!table) return { ...NOOP, key: "" }

    const key = makeColumnKey(title, table.cols)
    const col: ColumnSchema = { key, title, typeDef }

    const before = { cols: snapshot(table.cols), rows: snapshot(table.rows) }
    const after = {
        cols: [...snapshot(table.cols), col],
        rows: snapshot(table.rows).map((r) => ({ ...r, [key]: defaultValueFor(typeDef) })),
    }

    return { ...commit(boardId, nodeId, before, after), key }
}

/** delete a column and the value of that column in every row */
export const deleteColumn = (nodeId: string, key: string): Command => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    if (!table || !table.cols.some((c: { key: string; }) => c.key !== key)) return NOOP

    const before = { cols: snapshot(table.cols), rows: snapshot(table.rows) }
    const after = {
        cols: snapshot(table.cols).filter((c: { key: string; }) => c.key !== key),
        rows: snapshot(table.rows).map((r: { [x: string]: any; }) => {
            const { [key]: _removed, ...rest } = r
            return rest as Row
        }),
    }

    return commit(boardId, nodeId, before, after)
}

/**
 * Change the type of a column. The old contents are NOT convertible,
 * so every cell is reset to the default of the new type
 * (""/null/false/null/[]). Undo brings back the old type AND old values.
 */
export const changeColumnType = (nodeId: string, key: string, newType: ColumnType): Command => {
    console.log("PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP")
    console.log("PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP")
    console.log("PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP")
    console.log("PPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPP")
    console.log(nodeId, key, newType)
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    const col = table?.cols.find((c) => c.key === key)
    if (!table || !col || col.typeDef === newType) return NOOP

    const before = { cols: snapshot(table.cols), rows: snapshot(table.rows) }
    const after = {
        cols: snapshot(table.cols).map((c) => (c.key === key ? { ...c, typeDef: newType } : c)),
        rows: snapshot(table.rows).map((r) => ({ ...r, [key]: defaultValueFor(newType) })),
    }

    return commit(boardId, nodeId, before, after)
}



/**
 * Rename a column. Only the display title changes: the key stays the same,
 * because rows are stored under that key and changing it would orphan the data.
 * Empty / whitespace-only titles are rejected (no-op).
 */
export const renameColumn = (nodeId: string, key: string, newTitle: string): Command => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    const colIndex = table?.cols.findIndex((c) => c.key === key) ?? -1
    const title = newTitle.trim()

    if (!table || colIndex === -1 || !title) return NOOP

    const oldTitle = table.cols[colIndex].title
    if (title === oldTitle) return NOOP

    const set = (value: string) => {
        ; (setStore as any)("nodes", boardId, (n: any) => n.id === nodeId, "cols", colIndex, "title", value)
        saveChanges()
    }
    set(title)

    return {
        undo: () => set(oldTitle),
        redo: () => set(title),
    }
}



// ───────────────────────────── pagination ─────────────────────────────
// Pagination is view state, so these are plain functions with no undo/redo:
// otherwise Ctrl+Z would flip pages instead of undoing edits.

/** total number of pages (always at least 1, even for an empty table) */
export const getPageCount = (table: Pick<Table, "rows" | "rowsPerPage">) =>
    Math.max(1, Math.ceil(table.rows.length / table.rowsPerPage))

/** go to a page; out-of-range values are clamped to [1, pageCount] */
export const setActivePage = (nodeId: string, page: number) => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    if (!table || !Number.isFinite(page)) return

    const next = Math.min(Math.max(Math.trunc(page), 1), getPageCount(table))
    if (next === table.activePage) return

    patchTable(boardId, nodeId, { activePage: next })
    saveChanges()
}

/**
 * Change how many rows are shown per page.
 * The page is recalculated so the first row currently on screen stays
 * visible, instead of jumping to an unrelated page.
 */
export const setRowsPerPage = (nodeId: string, rowsPerPage: number) => {
    const boardId = getActiveBoardId()
    const table = getTable(boardId, nodeId)
    if (!table || !Number.isFinite(rowsPerPage)) return

    const size = Math.max(1, Math.trunc(rowsPerPage))
    if (size === table.rowsPerPage) return

    const firstVisibleRow = (table.activePage - 1) * table.rowsPerPage
    const nextPage = Math.min(
        Math.floor(firstVisibleRow / size) + 1,
        getPageCount({ rows: table.rows, rowsPerPage: size })
    )

    patchTable(boardId, nodeId, { rowsPerPage: size, activePage: nextPage })
    saveChanges()
}
