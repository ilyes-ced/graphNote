import { createMemo, Match, Show, Switch } from "solid-js"
import { store } from "../../shared/store"
import { NodeType, Reference as ReferenceType } from "../../types"
import Column from "../nodes/Column"
import Note from "../nodes/Note"
import Todo from "../nodes/Todo"
import Url from "../nodes/Url"
import Board from "../nodes/Board"
import Table from "../nodes/Table"
import Image from "../nodes/Image"
import Color from "../nodes/Color"
import Activity from "../nodes/Activity"
import Document from "../nodes/Document"
import Video from "../nodes/Video"
import Audio from "../nodes/Audio"
import TierList from "../nodes/TierList"
import Mermaid from "../nodes/Mermaid"
import Reference from "../nodes/Reference"


export type ReferenceProps = ReferenceType & {
    is_child?: boolean
}

export default (refNode: ReferenceProps) => {
    const node = createMemo(() => Object.values(store.nodes)
        .flat()
        .find((n) => n.id === refNode.original_node))

    return (
        <div id={refNode.id}>
            <Show when={node()} keyed fallback={<div>Not Found</div>}>
                {(n) =>
                    n.type === NodeType.Board ? (
                        <Board {...n} />
                    ) : (
                        <Switch fallback={<div>Not Found</div>}>
                            <Match when={n.type === NodeType.Column}>
                                <Column {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Note}>
                                <Note {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Todo}>
                                <Todo {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Url}>
                                <Url {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Table}>
                                <Table {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Image}>
                                <Image {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Color}>
                                <Color {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Activity}>
                                <Activity {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Document}>
                                <Document {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Video}>
                                <Video {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Audio}>
                                <Audio {...n} />
                            </Match>
                            <Match when={n.type === NodeType.TierList}>
                                <TierList {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Mermaid}>
                                <Mermaid {...n} />
                            </Match>
                            <Match when={n.type === NodeType.Reference}>
                                <Reference {...n} />
                            </Match>
                        </Switch>
                    )
                }
            </Show>
        </div>
    )
}
