import { For, Match, Show, Switch, createEffect, createSignal, onCleanup } from "solid-js"
import { ColumnType, Row } from "../../../types"
import BadgeCell, { sampleBadges } from "./BadgeCell"
import { Portal } from "solid-js/web"
import { Column } from "../Table";
import { Checkbox } from "../Todo";
import { setRowChecked } from "../../../shared/update/table";


export default function (props: { nodeId: string, index: number, row: Row; cols: Column[] }) {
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
        return (<Portal>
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
        </Portal>)
    }

    return (
        <tr>
            <td class="whitespace-nowrap border-2 border-card bg-background px-2 py-1 outline-none h-px">
                <Checkbox checked={props.row.checked} onToggle={(checked) => { setRowChecked(props.nodeId, props.index, !checked) }} />
            </td>

            <For each={props.cols}>
                {(col) => (
                    <td
                        class="whitespace-nowrap border-2 border-card bg-background px-2 py-1 outline-none h-px "
                        classList={{ "overflow-hidden text-ellipsis": col.typeDef === ColumnType.String }}
                    >
                        <Switch fallback={<div>Not Found</div>}>
                            <Match when={col.typeDef === ColumnType.String}>
                                <div contentEditable class="min-w-[3ch] outline-none cursor-text">
                                    {props.row[col.key] as string}
                                </div>
                            </Match>
                            <Match when={col.typeDef === ColumnType.Number}>
                                <input
                                    type="number"
                                    value={props.row[col.key] as number}
                                    class="field-sizing-content bg-transparent outline-none"
                                />
                            </Match>
                            <Match when={col.typeDef === ColumnType.Boolean}>
                                <div class="size-fit">
                                    <Checkbox checked={props.row[col.key]} onToggle={(checked) => {
                                        //TODO: check all rows
                                    }} />
                                </div>
                            </Match>
                            <Match when={col.typeDef === ColumnType.Date}>
                                <input
                                    type="date"
                                    value={props.row[col.key] as string}
                                    class="bg-transparent outline-none"
                                />
                            </Match>
                            <Match when={col.typeDef === ColumnType.Badge}>
                                <div
                                    class="badgeList border-dashed border-2 border-transparent hover:border-border cursor-pointer h-full"
                                    onClick={(e: MouseEvent) => {
                                        // here show the badges modal
                                        setMousePos({ x: e.clientX, y: e.clientY })
                                        setOpen(true)
                                    }}>
                                    <BadgeCell value={props.row[col.key] as string[]} />
                                </div>
                                <Show when={open()}>
                                    <BadgeModal />
                                </Show>
                            </Match>
                        </Switch>
                    </td>
                )}
            </For>


            <td class="whitespace-nowrap border-2 border-card bg-background px-2 py-1 outline-none h-px">
                <button
                    class="w-full px-2 py-1 outline-none hover:bg-accent transition-colors text-center cursor-pointer"
                    onClick={() => { }}>
                    ...
                </button>
            </td>

        </tr>
    )
}