import { For, Match, Show, Switch, createEffect, createSignal, on, onCleanup } from "solid-js"
import { CellValue, ColumnType, Row } from "../../../types"
import BadgeCell, { sampleBadges } from "./BadgeCell"
import { Portal } from "solid-js/web"
import { Column } from "../Table";
import { Checkbox } from "../Todo";
import { deleteRow, setRowChecked, updateCell } from "../../../shared/update/table";
import { RiSystemDeleteBin6Line } from 'solid-icons/ri'

export default function (props: { nodeId: string, index: number, row: Row; cols: Column[] }) {



    // one place to run a command and record it for undo
    const setCell = (key: string, value: CellValue) => {
        const command = updateCell(props.nodeId, props.index, key, value)
        // push `command` onto your undo history here
    }

    return (
        <tr>
            <td class="whitespace-nowrap border-2 border-card bg-background px-2 py-1 outline-none h-px">
                <Checkbox checked={props.row.checked} onToggle={(checked) => { setRowChecked(props.nodeId, props.index, checked) }} />
            </td>

            <For each={props.cols}>
                {(col) => (
                    <td
                        class="whitespace-nowrap border-2 border-card bg-background px-2 py-1 outline-none h-px "
                        classList={{ "overflow-hidden text-ellipsis": col.typeDef === ColumnType.String }}
                    >
                        <Switch fallback={<div>Not Found</div>}>
                            <Match when={col.typeDef === ColumnType.String}>
                                <StringCell
                                    nodeId={props.nodeId}
                                    rowIndex={props.index}
                                    colKey={col.key}
                                    value={props.row[col.key] as string}
                                />
                            </Match>
                            <Match when={col.typeDef === ColumnType.Number}>
                                <input
                                    type="number"
                                    value={(props.row[col.key] as number | null) ?? ""}
                                    class="field-sizing-content bg-transparent outline-none"
                                    onChange={(e) => {
                                        const raw = e.currentTarget.value
                                        const n = raw === "" ? null : e.currentTarget.valueAsNumber
                                        if (n !== null && Number.isNaN(n)) {
                                            e.currentTarget.value = String(props.row[col.key] ?? "") // revert
                                            return
                                        }
                                        setCell(col.key, n)
                                    }}
                                />
                            </Match>
                            <Match when={col.typeDef === ColumnType.Boolean}>
                                <div class="size-fit">
                                    <Checkbox
                                        checked={props.row[col.key] as boolean}
                                        onToggle={(checked) => setCell(col.key, checked)}
                                    />
                                </div>
                            </Match>
                            <Match when={col.typeDef === ColumnType.Date}>
                                <input
                                    type="date"
                                    value={(props.row[col.key] as string | null) ?? ""}
                                    class="bg-transparent outline-none"
                                    onChange={(e) => setCell(col.key, e.currentTarget.value || null)}
                                />
                            </Match>
                            <Match when={col.typeDef === ColumnType.Badge}>
                                <BadgeColumnCell
                                    value={props.row[col.key] as string[]}
                                    onChange={(ids) => {
                                        console.log("ferwouihfliuwehfliuwehfliuwhef;o")
                                        console.log("ferwouihfliuwehfliuwehfliuwhef;o")
                                        console.log("ferwouihfliuwehfliuwehfliuwhef;o")
                                        console.log("ferwouihfliuwehfliuwehfliuwhef;o")
                                        console.log(ids)
                                        setCell(col.key, ids)
                                    }}
                                />
                            </Match>
                        </Switch>
                    </td>
                )}
            </For>


            <td class="whitespace-nowrap border-2 border-card bg-background px-2 py-1 outline-none h-px">
                <button
                    class="w-full px-2 py-1 outline-none hover:bg-accent transition-colors text-center cursor-pointer flex items-center justify-center"
                    onClick={() => { deleteRow(props.nodeId, props.index) }}>
                    <RiSystemDeleteBin6Line class="text-red-400" />
                </button>
            </td>

        </tr>
    )
}


// each badge cell owns its own open state and position
const BadgeColumnCell = (props: { value: string[]; onChange: (ids: string[]) => void }) => {
    const [open, setOpen] = createSignal(false)
    const [mousePos, setMousePos] = createSignal({ x: 0, y: 0 })
    let modalRef: HTMLDivElement | undefined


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


    const BadgeModal = () => {
        return (
            <Portal>
                <div
                    ref={modalRef}
                    class="table_badge_modal fixed z-50 border-2 border-border bg-background p-2 [box-shadow:5px_5px_var(--color-primary)] w-100"
                    style={{
                        top: `${mousePos().y}px`,
                        left: `${mousePos().x}px`,
                    }}
                >
                    <input type="text" class="p-2 border-b-2 border-primary w-full outline-none" placeholder="Search" />
                    <div class="flex flex-wrap py-2">
                        <For each={sampleBadges}>
                            {(badge) => (
                                <button
                                    class="px-3 py-2 text-left hover:bg-card flex flex-wrap gap-3 cursor-pointer"
                                    onclick={() => {
                                        //TODO add the badge to the array of them in table
                                        setOpen(false)
                                    }}
                                >
                                    <BadgeCell value={[badge.id]} />
                                </button>
                            )}
                        </For>
                    </div>
                    <button
                        class="w-full px-3 py-2 text-left hover:bg-card flex items-stretch gap-3 cursor-pointer"
                        onclick={() => {
                            //TODO add badge to store of badges

                            setOpen(false)
                        }}
                    >
                        +
                    </button>
                </div>
            </Portal>
        )
    }

    return (
        <>
            <div
                class="badgeList border-dashed border-2 border-transparent hover:border-border cursor-pointer h-full"
                onClick={(e: MouseEvent) => {
                    setMousePos({ x: e.clientX, y: e.clientY })
                    setOpen(true)
                }}
            >
                <BadgeCell value={props.value} />
            </div>
            <Show when={open()}>
                {/* adapt to your modal's API: it needs the current ids and a way to report changes */}
                <BadgeModal
                    pos={mousePos()}
                    value={props.value}
                    onChange={props.onChange}
                    onClose={() => setOpen(false)}
                />
            </Show>
        </>
    )
}



const StringCell = (props: {
    nodeId: string
    rowIndex: number      // real index in table.rows, not the index on the page
    colKey: string
    value: string
}) => {
    let ref!: HTMLDivElement

    // push external changes (undo/redo, sort, etc.) into the DOM,
    // but never while the user is typing, or the caret jumps
    createEffect(
        on(
            () => props.value,
            (value) => {
                if (document.activeElement !== ref && ref.textContent !== value) {
                    ref.textContent = value
                }
            }
        )
    )

    const commit = () => {
        const text = ref.textContent ?? ""
        if (text === props.value) return
        const command = updateCell(props.nodeId, props.rowIndex, props.colKey, text)
        // push `command` onto your undo history here
    }

    return (
        <div
            ref={(el) => {
                ref = el
                el.textContent = props.value   // initial content, set once
            }}
            contentEditable="plaintext-only"
            class="min-w-[3ch] outline-none cursor-text"
            onBlur={commit}
            onKeyDown={(e) => {
                if (e.key === "Enter") {
                    e.preventDefault()
                    ref.blur()                 // Enter commits
                } else if (e.key === "Escape") {
                    ref.textContent = props.value   // Escape cancels
                    ref.blur()
                }
            }}
        />
    )
}