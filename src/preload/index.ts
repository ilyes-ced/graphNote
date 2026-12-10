import { contextBridge, ipcRenderer } from "electron"
import { electronAPI } from "@electron-toolkit/preload"

// Custom APIs for renderer
const api = {
	getNodes: () => ipcRenderer.invoke("getNodes"),
	getEdges: () => ipcRenderer.invoke("getEdges"),
	getSettings: () => ipcRenderer.invoke("getSettings"),
	saveNodes: (nodes: any) => ipcRenderer.invoke("saveNodes", nodes),
	saveEdges: (edges: any) => ipcRenderer.invoke("saveEdges", edges),
	saveSettings: (settings: any) => ipcRenderer.invoke("saveSettings", settings),
	readGraph: () => ipcRenderer.invoke("readGraph"),
	writeFile: (data: any) => ipcRenderer.invoke("writeFile", data),
	copyFile: (data: any) => ipcRenderer.invoke("copyFile", data),
	downloadUrlImage: (data: any) => ipcRenderer.invoke("downloadUrlImage", data),
	copyFileUnique: (data: any) => ipcRenderer.invoke("copyFileUnique", data),
	readImage: (filePath: string) => ipcRenderer.invoke("readImage", filePath),
	scrapeUrl: (data: any) => ipcRenderer.invoke("scrapeUrl", data),
	backUpSave: () => ipcRenderer.invoke("backUpSave"),
	cacheUrl: (data: any) => ipcRenderer.invoke("cacheUrl", data),
	cacheYoutubeVid: (data: any) => ipcRenderer.invoke("cacheYoutubeVid", data),
	deleteCachedYoutubeVid: (data: any) => ipcRenderer.invoke("deleteCachedYoutubeVid", data),
	checkCacheYoutubeVidExists: (data: any) => ipcRenderer.invoke("checkCacheYoutubeVidExists", data),
	openFileDefault: (data: any) => ipcRenderer.invoke("openFileDefault", data),
	onYoutubeDownloadProgress: (callback) => ipcRenderer.on("youtube-download-progress", (_, data) => callback(data)),
	onYoutubeDownloadComplete: (callback) => ipcRenderer.on("youtube-download-complete", (_, data) => callback(data)),
	getLocalVideo: (data: any) => ipcRenderer.invoke("getLocalVideo", data),
	getLocalAudio: (data: any) => ipcRenderer.invoke("getLocalAudio", data),
	getSizes: () => ipcRenderer.invoke("getSizes"),
	selectFile: (selectFile?: { h: number, w: number }) => ipcRenderer.invoke("selectFile", selectFile),
	deleteUnusedFiles: () => ipcRenderer.invoke("deleteUnusedFiles")
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
	try {
		contextBridge.exposeInMainWorld("electron", electronAPI)
		contextBridge.exposeInMainWorld("api", api)
	} catch (error) {
		console.error(error)
	}
} else {
	// @ts-ignore (define in dts)
	window.electron = electronAPI
	// @ts-ignore (define in dts)
	window.api = api
}
