import { Badge } from "@/renderer/src/types"
import { For, Show } from "solid-js"

export const sampleBadges: Badge[] = [
    { id: "todo", label: "To do", color: "#000908" },
    { id: "in-progress", label: "In progress", color: "#111918" },
    { id: "done", label: "Done", color: "#2229d8" },
    { id: "react", label: "React", color: "#a33a38" },
    { id: "solid", label: "SolidJS", color: "#444128" },
    { id: "node", label: "Node.js", color: "#50f958" }
]
export const badgeRegistry = new Map<string, Badge>(sampleBadges.map((b) => [b.id, b]))

const getContrastColor = (hex: string) => {
    const h = hex.replace("#", "")
    const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h
    const r = parseInt(full.slice(0, 2), 16)
    const g = parseInt(full.slice(2, 4), 16)
    const b = parseInt(full.slice(4, 6), 16)
    // perceived luminance (WCAG-ish)
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
    return luminance > 0.6 ? "#000000" : "#ffffff"
}

const BadgePill = (props: { badge: Badge }) => (
    <span
        class="border-2 inline-flex items-center whitespace-nowrap px-2 py-0.5 text-xs font-medium"
        style={{
            "background-color": `${props.badge.color}50`,
            color: getContrastColor(props.badge.color),
            "border-color": props.badge.color,
        }}
    >
        {props.badge.label}
    </span>
)

export default function (props: { value: string[] | undefined }) {
    return (
        <div class="flex flex-wrap gap-1">
            <For each={props.value ?? []}>
                {(id) => (
                    <Show
                        when={badgeRegistry.get(id)}
                        fallback={
                            <span class="inline-flex items-center border border-dashed px-2 py-0.5 text-xs text-muted-foreground">
                                {id}
                            </span>
                        }
                    >
                        {(badge) => <BadgePill badge={badge()} />}
                    </Show>
                )}
            </For>
        </div>
    )
}