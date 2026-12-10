import { ElectronAPI } from "@electron-toolkit/preload"

declare global {
	interface Window {
		electron: ElectronAPI
		api: {
			getNodes: () => Promise<any>
			getEdges: () => Promise<any>
			getSettings: () => Promise<any>
			saveNodes: (nodes: any) => Promise<any>
			saveEdges: (edges: any) => Promise<any>
			saveSettings: (settings: any) => Promise<any>
			readGraph: () => Promise<any>
			writeFile: (data: { name: string; data: Uint8Array; fileType: string }) => Promise<{ success: boolean; path: string }>
			copyFile: (data: { src: string }) => Promise<any>
			downloadUrlImage: (data: { url: string }) => Promise<any>
			copyFileUnique: (data: { path: string }) => Promise<{ res: boolean; text: string }>
			readImage: (string) => Promise<Buffer>
			scrapeUrl: (data: { url: string; cache: boolean }) => Promise<any>
			backUpSave: () => Promise<any>
			cacheUrl: (url: string) => Promise<string>
			deleteCachedYoutubeVid: (url: string) => Promise<any>
			checkCacheYoutubeVidExists: (url: string) => Promise<any>
			openFileDefault: (path: string) => Promise<any>
			cacheYoutubeVid: (url: string) => Promise<any>
			onYoutubeDownloadProgress: (callback: any) => Promise<any>
			onYoutubeDownloadComplete: (callback: any) => Promise<any>
			getLocalVideo: (vidName: any) => Promise<any>
			getLocalAudio: (vidName: any) => Promise<any>
			getSizes: () => Promise<any>
			selectFile: (resolution?: { h: number, w: number }) => Promise<any>
			deleteUnusedFiles: () => Promise<any>
		}
	}
}