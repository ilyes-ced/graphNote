import { Match, Show, Switch, createEffect, createSignal, onCleanup, onMount } from "solid-js"
import Editor from "./Editor"
import mermaid from 'mermaid';
import { MdFillEdit } from "solid-icons/md";
import DOMPurify from "dompurify";
import EditableTitle from "./EditableTitle";
import { Mermaid as MermaidType } from "../../types"
import { debounce } from "../../shared/utils";
import { updateNodeGraph, updateNodeWidth } from "../../shared/update";
import * as monaco from 'monaco-editor';

type MermaidProps = MermaidType & {
    is_child?: boolean
}

/**
 * 
rgb(9, 9, 11)      #09090B
rgb(250, 250, 250) #FAFAFA
rgb(255, 100, 103) #FF6467
rgb(245, 74, 0)    #F54A00
rgb(20, 71, 230)   #1447E6
rgb(0, 188, 125)   #00BC7D
rgb(253, 154, 0)   #FD9A00
rgb(173, 70, 255)  #AD46FF
rgb(255, 32, 86)   #FF2056
*/

monaco.editor.defineTheme("app-dark", {
    base: "vs-dark",      // "vs" | "vs-dark" | "hc-black"
    inherit: true,        // keep the base theme's rules and fill in the rest
    rules: [
        // foreground has no leading "#"
        { token: "keyword", foreground: "F54A00" },
        { token: "operator", foreground: "1447E6" },
        { token: "string", foreground: "00BC7D" },
        { token: "comment", foreground: "7f848e", fontStyle: "FD9A00" },
        { token: "delimiter.bracket", foreground: "ff0000" },
    ],
    colors: {
        "editor.background": "#09090B",
        "editor.foreground": "#FAFAFA",

        // selection
        "editor.selectionBackground": "#3b82f666",
        "editor.inactiveSelectionBackground": "#3b82f633",
        "editor.selectionHighlightBackground": "#3b82f633", // other matches of the selected text

        // current line
        "editor.lineHighlightBackground": "#ffffff0a",
        "editor.lineHighlightBorder": "#00000000",

        // caret and gutter
        "editorCursor.foreground": "#3b82f6",
        "editorLineNumber.foreground": "#64748b",
        "editorLineNumber.activeForeground": "#e2e8f0",
        "editorGutter.background": "#09090B",

        // indent guides, widgets, scrollbar
        "editorIndentGuide.background1": "#ffffff14",
        "scrollbarSlider.background": "#ffffff1a",
        "scrollbarSlider.hoverBackground": "#ffffff33",
        "focusBorder": "#00000000", // removes the focus outline
    },
})


import { registerMermaid } from '@mermaid-js/language-service-monaco';
import { setStore } from "../../shared/store";
function CodeEditor(props: {
    value: string
    onChange: (v: string) => void
}) {
    let parent!: HTMLDivElement
    let editor: monaco.editor.IStandaloneCodeEditor | undefined
    const [height, setHeight] = createSignal(200)

    onMount(async () => {
        await registerMermaid(monaco)
        editor = monaco.editor.create(parent, {
            value: props.value, // read once, don't feed changes back in
            language: "mermaid",
            theme: "app-dark",
            automaticLayout: true,
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            fontSize: 14,
            tabSize: 2,

            lineNumbers: "on",
            lineNumbersMinChars: 2,   // main fix, default is 5
            lineDecorationsWidth: 6,  // gap between numbers and code, default 10
            glyphMargin: false,       // removes the icon column
            folding: false,           // removes the fold arrow column
        })

        editor.onDidChangeModelContent(() => props.onChange(editor!.getValue()))

        editor.onDidFocusEditorWidget(() => setStore("textFocused", true))
        editor.onDidBlurEditorWidget(() => setStore("textFocused", false))

        // auto-grow with content (Monaco needs an explicit container height)
        editor.onDidContentSizeChange((e) =>
            setHeight(Math.min(Math.max(e.contentHeight, 120), 600))
        )
    })

    onCleanup(() => editor?.dispose())

    return (
        <div
            ref={parent}
            class="mermaidTextEditor  border-border"
            style={{ height: `${height()}px` }}
        />
    )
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
                        <pre class="mt-2 text-sm text-destructive whitespace-pre-wrap">{error()}</pre>
                    </Show>
                    <div class="">
                        <div class="mt-3 w-full overflow-x-auto" innerHTML={DOMPurify.sanitize(svg(), { USE_PROFILES: { svg: true, svgFilters: true } })} />
                    </div>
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
