import { For, Show, createSignal, onMount } from "solid-js"
import { Button } from "./ui/button"
import { setStore, store } from "../shared/store"

import { FiChevronsRight } from 'solid-icons/fi'
import { FaSolidDatabase } from 'solid-icons/fa'
import { AiFillMoon } from 'solid-icons/ai'
import { IoSettingsSharp } from 'solid-icons/io'
import { FaSolidTrashAlt } from 'solid-icons/fa'
import { Portal } from "solid-js/web"
import { AiOutlineHome } from 'solid-icons/ai'

export default () => {
	const [dataSize, setDataSize] = createSignal({
		totalSize: 0,
		imageSize: 0,
		youtubeCacheSize: 0,
		urlMetadataSize: 0
	})

	const breadcrumbsClick = (index: number) => {
		setStore("activeBoards", (items) => items.slice(0, index + 1))
	}

	onMount(async () => {
		const sizes = await window.api.getSizes()
		console.log(sizes)
		setDataSize(sizes)
	})

	return (
		<div id="topbar" class="z-50 absolute w-full flex flex-row justify-between items-center bg-transparent p-[12px] pointer-events-none">
			<div id="breadcrumbContainer" class="flex flex-row space-y-4 overflow-x-visible">
				<div class="flex flex-row">
					<For each={store.activeBoards}>
						{(breadcrumb, index) => {
							return (
								<>
									<div
										id={`${breadcrumb.id}`}
										class="px-[5px] border-2 border-border transition duration-100 ease-out pointer-events-auto bg-background"
										classList={{
											breadcrumb_path: true,
											breadcrumb: !(index() === store.activeBoards.length - 1),
											"hover:bg-primary": !(index() === store.activeBoards.length - 1),
											"border-primary": index() === store.activeBoards.length - 1
										}}
										onClick={() => (!(index() === store.activeBoards.length - 1) ? breadcrumbsClick(index()) : undefined)}
										style={{
											cursor: !(index() === store.activeBoards.length - 1) ? "pointer" : "default"
										}}
										onPointerUp={(e) => {
											console.log(e)
											if (!(index() === store.activeBoards.length - 1)) {
												console.log(e)
											}
										}}
									>
										<div class="flex items-center space-x-2">
											<div class="self-stretch aspect-square flex items-center justify-center">
												<AiOutlineHome class="size-full" size={20} />
												{/*
												<div class="border p-2">
													{store.textFocused ? "true" : "false"}
												</div>
													*/}
											</div>
											<div class="p-[5px]">{breadcrumb.title}</div>
										</div>
									</div>
									{!(index() === store.activeBoards.length - 1) && (
										<span class="self-center mx-1 my-0 ">
											<FiChevronsRight />
										</span>
									)}
								</>
							)
						}}
					</For>
				</div>
			</div>

			<div class="flex justify-center items-center space-x-2">
				<Show when={store.selectedNodes.size > 0}>
					<div class="px-2 flex space-x-2">
						<p class="text-primary font-extrabold">{store.selectedNodes.size}</p>
						<p>Nodes Selected</p>
					</div>
				</Show>

				<Button class="bg-background pointer-events-auto border border-transparent hover:border-primary" variant={"secondary"} onClick={() => setStore("showStorageMenu", !store.showStorageMenu)}>
					<FaSolidDatabase class="size-full" />
				</Button>

				<Button class="bg-background pointer-events-auto border border-transparent hover:border-primary" variant={"secondary"} onClick={() => setStore("settingsModal", !store.settingsModal)}>
					<IoSettingsSharp class="size-full" />
				</Button>

				<Button class="bg-background pointer-events-auto border border-transparent hover:border-primary" variant={"secondary"}>
					<AiFillMoon class="size-full" />
				</Button>

				<Button onClick={() => { window.api.deleteUnusedFiles() }} class="bg-background pointer-events-auto border border-transparent hover:border-primary" variant={"secondary"}>
					<FaSolidTrashAlt class="size-full" />
				</Button>
			</div>

			<Portal>
				<div
					class={`fixed inset-0 z-50 ${store.showStorageMenu ? "opacity-100" : "opacity-0 pointer-events-none"}`}
					onClick={(e) => {
						if (e.target === e.currentTarget) setStore("showStorageMenu", false); // only backdrop clicks
					}}
				>
					<div class="absolute top-[60px] right-[8px] [box-shadow:5px_5px_var(--color-primary)] border-2 border-border p-4 w-fit bg-background space-y-4">
						<div>
							Total storage occupied: <span class="font-extrabold text-primary">{Math.round(dataSize().totalSize / 1000 / 1000)}MB</span> ||{" "}
							<span class="font-extrabold text-primary">{Math.round(dataSize().totalSize / 1024 / 1024)}MiB</span>
						</div>
						<div>
							Images storage occupied: <span class="font-extrabold text-primary">{Math.round(dataSize().imageSize / 1000 / 1000)}MB</span> ||{" "}
							<span class="font-extrabold text-primary">{Math.round(dataSize().imageSize / 1024 / 1024)}MiB</span>
						</div>
						<div>
							Youtube videos storage occupied:{" "}
							<span class="font-extrabold text-primary">{Math.round(dataSize().youtubeCacheSize / 1000 / 1000)}MB</span> ||{" "}
							<span class="font-extrabold text-primary">{Math.round(dataSize().youtubeCacheSize / 1024 / 1024)}MiB</span>
						</div>
						<div>
							Urls metadata storage occupied:{" "}
							<span class="font-extrabold text-primary">{Math.round(dataSize().urlMetadataSize / 1000 / 1000)}MB</span> ||{" "}
							<span class="font-extrabold text-primary">{Math.round(dataSize().urlMetadataSize / 1024 / 1024)}MiB</span>
						</div>
					</div>
				</div>
			</Portal >
		</div >
	)
}
