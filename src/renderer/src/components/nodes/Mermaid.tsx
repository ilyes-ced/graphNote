import { Match, Show, Switch, createEffect, createSignal, onCleanup, onMount } from "solid-js"
import Editor from "./Editor"
import mermaid from 'mermaid';
import { MdFillEdit } from "solid-icons/md";
import DOMPurify from "dompurify";
import EditableTitle from "./EditableTitle";
import { Mermaid as MermaidType } from "../../types"

import { EditorView, basicSetup } from 'codemirror';
import { mermaid as mermaidLSC } from '@mermaid-js/language-service-codemirror';
import { debounce } from "../../shared/utils";
import { updateNodeGraph, updateNodeWidth } from "../../shared/update";


type MermaidProps = MermaidType & {
    is_child?: boolean
}


function CodeEditor(props: { value: string; onChange: (v: string) => void }) {
    let parent!: HTMLDivElement
    let view: EditorView | undefined

    onMount(async () => {
        const lsc = await mermaidLSC()
        view = new EditorView({
            doc: props.value, // read once, don't feed changes back in
            extensions: [
                basicSetup,
                lsc,
                EditorView.updateListener.of((u) => {
                    if (u.docChanged) props.onChange(u.state.doc.toString())
                }),
            ],
            parent,
        })
    })
    onCleanup(() => view?.destroy())

    return <div ref={parent} class="border border-border cursor-text" />
}



export default (node: MermaidProps) => {
    const [svg, setSvg] = createSignal("")
    const [error, setError] = createSignal("")
    const [showDiagram, setShowDiagram] = createSignal(true)

    const saveGraph = debounce((v: string) => updateNodeGraph(node.id, v), 400)

    const changeWidth = (svg: string) => {
        console.log(svg)
        const doc = new DOMParser().parseFromString(svg, "image/svg+xml")
        const vb = doc.documentElement.viewBox.baseVal
        console.log(vb.width)
        updateNodeWidth(node.id, vb.width)

    }

    let renderCount = 0
    createEffect(() => {
        //TODO: on change also change the width to the svgs width
        const graph = node.graph
        const n = ++renderCount
        const id = `m-${node.id.replace(/[^a-zA-Z0-9_-]/g, "")}-${n}`

        mermaid
            .render(id, graph)
            .then(({ svg }) => {
                if (n !== renderCount) return // a newer render superseded this one
                setSvg(svg)
                //? changes the ndoe width but the effect does not auto update
                //changeWidth(svg)
                setError("")
            })
            .catch((e) => {
                document.getElementById(`d${id}`)?.remove() // mermaid leaves its error node behind
                if (n === renderCount) setError(e?.message ?? String(e))
            })
    })

    return (
        <div class="p-5">
            <Show when={node.showTitle}>
                <div class="p-2 text-2xl font-bold">
                    <EditableTitle nodeId={node.id} title={node.title || ""} />
                </div>
            </Show>

            <div
                onClick={() => setShowDiagram(!showDiagram())}
                class="z-50 edit_toggle cursor-pointer absolute top-0 left-0 aspect-square hover:bg-background/40 border border-transparent hover:border-border opacity-0 group-hover/edit:opacity-100 pointer-events-none group-hover/edit:pointer-events-auto transition-all duration-200 ease-in-out"
            >
                <MdFillEdit />
            </div>

            <Switch fallback={<div>Not Found</div>}>
                <Match when={showDiagram()}>
                    <div
                        class="w-full overflow-x-auto"
                        innerHTML={DOMPurify.sanitize(svg(), { USE_PROFILES: { svg: true, svgFilters: true } })}
                    />
                </Match>



                <Match when={!showDiagram()}>
                    <CodeEditor value={node.graph} onChange={saveGraph} />
                    <Show when={error()}>
                        <pre class="mt-2 text-sm text-red-400 whitespace-pre-wrap">{error()}</pre>
                    </Show>
                    <div class="mt-3 w-full overflow-x-auto" innerHTML={svg()} />
                </Match>
            </Switch>




            <Show when={node.showDescription}>
                <Editor
                    id={node.id}
                    desc={node.description ?? '{"type":"doc","content":[{"type":"paragraph","attrs":{"textAlign":null}}]}'}
                />
            </Show>
        </div>
    )
}
