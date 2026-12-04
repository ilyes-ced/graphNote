import { Match, Show, Switch, createEffect, createSignal, on, onCleanup, onMount } from "solid-js"
import { Url } from "../../types"
import { AiOutlineDownload, AiOutlineLink } from 'solid-icons/ai'
import { FaSolidPlay, FaSolidTrashAlt } from 'solid-icons/fa'
import { TbOutlineResize } from 'solid-icons/tb'
import { updateNodeDesc, updateURL } from "../../shared/update"
import { store } from "../../shared/store"
import Editor from "./Editor"
import "@videojs/html/video/player"
import "@videojs/html/video/skin"
import { readImage } from "../../shared/utils"

type UrlProps = Url & {
	is_child?: boolean
}

type MetaData = {
	title: string
	description: string
	image: ArrayBuffer
	favicon: ArrayBuffer
}

//TODO: add cashing system
//TODO: store them Documents/graphnote/cache and search there first if it doesnt exist do scrape_url
export default (node: UrlProps) => {
	let videoRef!: any

	const [localVid, setLocalVid] = createSignal<string | null>(null)
	const [downloadProgress, setDownloadProgress] = createSignal(0)
	const [isPlaying, setIsPlaying] = createSignal(false)
	const [srcImage, setSrcImage] = createSignal<string>("")
	const [srcFav, setSrcFav] = createSignal<string>("")
	const [expand, setExpand] = createSignal(false)
	const [ytVidDownloaded, setYtVidDownloaded] = createSignal(false)

	const [metaData, setMetaData] = createSignal<MetaData>({
		title: "placeholder",
		description: "placeholder",
		image: new ArrayBuffer(0),
		favicon: new ArrayBuffer(0)
	})

	function isRedditUrl(url: string): boolean {
		try {
			const hostname = new URL(url).hostname.toLowerCase()

			return hostname === "reddit.com" || hostname === "www.reddit.com" || hostname.endsWith(".reddit.com")
		} catch {
			return false
		}
	}

	const setImageFromArrayBuffer = (buffer: ArrayBuffer, type: "image" | "favicon") => {
		if (!buffer?.byteLength) return
		const url = URL.createObjectURL(new Blob([buffer]))
		const [get, set] = type === "image" ? [srcImage, setSrcImage] : [srcFav, setSrcFav]
		if (get()) URL.revokeObjectURL(get())
		set(url)
	}

	onCleanup(() => {
		URL.revokeObjectURL(srcImage())
		URL.revokeObjectURL(srcFav())
	})

	const YT = /^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be)\/.+$/
	const isYoutubeUrl = () => YT.test(node.url)

	const checkCache = async () => {
		if (!isYoutubeUrl()) return
		const res = await window.api.checkCacheYoutubeVidExists(node.url)
		console.log(":::::::::::::::::::::::::::::::::::::::res.success")
		console.log(":::::::::::::::::::::::::::::::::::::::res.success")
		console.log(":::::::::::::::::::::::::::::::::::::::res.success")
		console.log(res.success)
		setYtVidDownloaded(res.success)
	}

	const getMetaData = async (url: string): Promise<MetaData | null> => {
		try {
			const message = await window.api.scrapeUrl({ url: url, cache: store.userConfig.cacheUrlData })
			let last = 0
			window.api.onYoutubeDownloadProgress((data: any) => {
				if (getYouTubeVideoId(node.url) == data.vidId) {
					if (data.progress < last) {
						setDownloadProgress(50 + data.progress / 2)
					} else {
						setDownloadProgress(data.progress / 2)
					}
					last = data.progress
				}
			})

			window.api.onYoutubeDownloadComplete(async (data: any) => {
				if (getYouTubeVideoId(node.url) == data.vidId) {
					setDownloadProgress(100)
					setTimeout(async () => {
						setDownloadProgress(0)
						//? once a vid is downloaded it turns from youtube vid to local vid
						var cacheRes = await window.api.checkCacheYoutubeVidExists(node.url)
						if (cacheRes.success) {
							const videoFile = await window.api.getLocalVideo(cacheRes.fileName)
							setLocalVid(videoFile)
							setYtVidDownloaded(true)
						}
					}, 3000)
					//TODO: change from youtube vid to local vid
				}
			})
			return message
		} catch (error) {
			console.error("Error scraping metadata:", error)
			return null
		}
	}


	//? this needs to be done when the url is first created not everytime is initiated
	//TODO: it runs when url is created from url node but not from a note node.
	const fetchMetaData = (firstTime?: boolean) => {
		// Defer to next microtask to avoid blocking render
		queueMicrotask(() => {
			getMetaData(node.url).then(async (res) => {
				if (res) {
					console.log(res)
					setMetaData(res)
					if (node.thumbnailImg) {
						//! use the thumbnail image
						setSrcImage(await readImage(node.thumbnailImg))
					} else {
						setImageFromArrayBuffer(res.image, "image")
					}
					setImageFromArrayBuffer(res.favicon, "favicon")
					if (firstTime || !node.description) {
						updateNodeDesc(node.id, JSON.stringify({
							type: "doc",
							content: [{
								type: "paragraph", content: res.description
									? [{ type: "text", text: res.description }] : []
							}],
						}))
					}
				}
			})
		})
	}

	onMount(async () => {
		fetchMetaData()
		if (isYoutubeUrl()) {
			if (store.userConfig.youtubeVidCache) {
				var cacheRes = await window.api.cacheYoutubeVid(node.url)
				if (cacheRes.message == "file is already downloaded") {
					const videoFile = await window.api.getLocalVideo(cacheRes.fileName)
					setLocalVid(videoFile)
					setYtVidDownloaded(true)
				}
			} else {
				var cacheRes = await window.api.checkCacheYoutubeVidExists(node.url)
				console.log(cacheRes)
				if (cacheRes.success) {
					const videoFile = await window.api.getLocalVideo(cacheRes.fileName)
					setLocalVid(videoFile)
					setYtVidDownloaded(true)
				}
			}
		}
	})

	createEffect(() => {
		if (localVid()) videoRef?.load()
	})

	createEffect(on(() => node.url, (url, prev) => {
		if (!url) return
		fetchMetaData(prev === "")
		checkCache()
	}, { defer: true }))

	createEffect(on(() => node.thumbnailImg, async (thumbnailImg) => {
		if (!thumbnailImg) {
			setImageFromArrayBuffer(metaData().image, "image")
		} else {
			setSrcImage(await readImage(thumbnailImg))
		}
	}, { defer: true }))




	const transformUrl = (e: any) => {
		const input = e.target as HTMLInputElement
		const value = input.value
		try {
			new URL(value)
			//? disable inout on seccfull URL to avoid it double firing once we press enter than unfocus the input
			input.disabled = true
			updateURL(node.id, value)
			fetchMetaData(true)
		} catch {
			console.log("invalid url format")
			input.value = ""
			input.placeholder = "invalid URL, try again"
		}
	}

	function getYouTubeVideoId(url: string) {
		const regex = /(?:youtube\.com\/.*v=|youtu\.be\/|youtube\.com\/embed\/)([^&?/]+)/
		const match = url.match(regex)
		return match ? match[1] : null
	}

	//? "wait_load" class name is needed for elements that take time to load the assets like url images
	return (
		<div class="space-y-2">
			<Switch
				fallback={
					<div class="relative flex items-center justify-center">
						<Show when={isYoutubeUrl()}>
							<div class="absolute bottom-2 right-2 flex gap-1 z-50 opacity-0 group-hover/extend:opacity-100 pointer-events-none group-hover/extend:pointer-events-auto transition-all duration-200">
								<div
									onClick={async () => {
										if (ytVidDownloaded()) {
											//unset local vid
											window.api.deleteCachedYoutubeVid(node.url)
											setLocalVid(null)
											setYtVidDownloaded(false)
										}
									}}
									class="p-2 url_buttons"
									classList={{
										"bg-primary/50 hover:bg-primary transition-colors cursor-pointer": ytVidDownloaded(),
									}}
									style={{
										border: `1px solid var(--color-primary)`,
										color: node.textColor,
										"box-shadow": `0 0 12px ${node.textColor}22`
									}}
								>
									<FaSolidTrashAlt size={16} />
								</div>

								<div
									onClick={() => setExpand(!expand())}
									class="cursor-pointer p-2 url_buttons bg-primary/50 hover:bg-primary transition-colors"
									style={{
										border: `1px solid var(--color-primary)`,
										color: node.textColor,
										"box-shadow": `0 0 12px ${node.textColor}22`
									}}
								>
									<TbOutlineResize size={16} />
								</div>

								<div
									onClick={async () => {
										if (!ytVidDownloaded()) {
											var cacheRes = await window.api.cacheYoutubeVid(node.url)
											if (cacheRes.message == "file is already downloaded") {
												const videoFile = await window.api.getLocalVideo(cacheRes.fileName)
												setLocalVid(videoFile)
											}
										}
									}}
									class="p-2 url_buttons"
									classList={{
										"bg-primary/50 hover:bg-primary transition-colors cursor-pointer": !ytVidDownloaded(),
									}}
									style={{
										border: `1px solid var(--color-primary)`,
										color: node.textColor,
										"box-shadow": `0 0 12px ${node.textColor}22`
									}}
								>
									<AiOutlineDownload size={16} />
								</div>
							</div>
						</Show>

						{
							isYoutubeUrl() && (
								<div
									class="size-10 rounded-full bg-black border-2 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-pointer flex items-center justify-center youtube_play_button"
									onClick={() => {
										setIsPlaying(true)
										videoRef.play()
									}}
								>
									<FaSolidPlay />
								</div>
							)
						}
						<img class="wait_load url_thumbnail pointer-events-none" src={srcImage()} loading="eager" alt="" />

						<Show when={downloadProgress() > 0}>
							<div class="z-50 absolute left-1/2 -translate-x-1/2 bottom-2 w-1/2 flex flex-col items-center space-y-1">
								<div
									class="font-extrabold"
									style={{
										color: node.color,
										background: node.textColor
									}}
								>
									{downloadProgress()} % <Show when={downloadProgress() == 100}>Download Complete!</Show>
								</div>
								<div class="w-full h-2 overflow-hidden" style={{ background: node.color }}>
									<div
										class="h-full transition-all duration-300"
										style={{
											width: `${downloadProgress()}%`,
											background: node.textColor
										}}
									/>
								</div>
							</div>
						</Show>
					</div >
				}
			>
				{/*
					<Match when={isRedditUrl(node.url)}>test</Match>
					 */}
				< Match when={node.url === ""} >
					<div class="flex items-center space-x-2 px-5">
						<AiOutlineLink />
						<input
							type="text"
							placeholder="input your URL here"
							class="url_input p-5 size-full outline-0"
							onBlur={transformUrl}
							onKeyDown={(e) => {
								if (e.key === "Enter") transformUrl(e)
							}}
						/>
					</div>
				</Match >
				<Match when={isYoutubeUrl() && localVid() != null && isPlaying()}>
					<video-player
						style={{
							"--media-border-radius": "0rem",
							"--media-color-primary": node.textColor ?? "var(--color-primary)"
						}}
					>
						<video-skin>
							<video src={localVid() ?? ""} ref={videoRef} id="videoPlayer"></video>
						</video-skin>
					</video-player>
				</Match>
				<Match when={isYoutubeUrl() && isPlaying()}>
					<div
						style={{
							position: "relative",
							width: "100%",
							"padding-bottom": "56.25%" /* 16:9 aspect ratio = 9 / 16 * 100 */
						}}
					>
						<iframe
							src={`https://www.youtube.com/embed/${getYouTubeVideoId(node.url)}?autoplay=1`}
							style={{
								position: "absolute",
								top: 0,
								left: 0,
								width: "100%",
								height: "100%"
							}}
							allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
							allowfullscreen
						></iframe>
					</div>
				</Match>
			</Switch >

			<Show when={node.url != ""}>
				<div class="text_container p-4 space-y-2 overflow-hidden text-ellipsis m-0">
					<div class="url_container flex flex-row items-center space-x-2">
						<img class="url_thumbnail size-4" src={srcFav()} loading="lazy" alt="favicon" />
						<div class="truncate">
							<a class="url text-xs font-bold text-foreground truncate" href={node.url}>
								{node.url}
							</a>
						</div>
					</div>

					<div>
						<a class="underline text-primary font-extrabold" href={node.url}>
							{metaData().title}
						</a>
					</div>

					<Show when={node.showDescription}>
						<Editor id={node.id} desc={node.description} />
					</Show>
				</div>
			</Show>
		</div >
	)
}
