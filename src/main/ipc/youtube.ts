import fs from "fs/promises"
import { BrowserWindow, ipcMain } from "electron";
import { readdirSync } from "fs"
import { basePath } from "../config/paths";
import path from "path";
import { cleanYoutubeUrl, getYouTubeVideoId } from "../utils/youtube";
import { createDir } from "../utils/fs";
import youtubedl from "youtube-dl-exec"

export function registerYoutubeIpc(mainWindow: BrowserWindow) {

    ipcMain.handle("cacheYoutubeVid", async (event, url: string) => {
        console.log("download started")
        console.log(url)
        createDir("cache/youtube")
        const vidId = getYouTubeVideoId(url)
        if (!vidId) {
            return {
                success: false,
                message: "failed to get id from youtube url"
            }
        }

        //TODO: check the file doesnt exist first
        const files = readdirSync(`${basePath}/cache/youtube/`)
        const file = files.find((file) => file.startsWith(vidId)) ? files.find((file) => file.startsWith(vidId)) : null
        if (file) {
            console.log("file is already downloaded")
            event.sender.send("youtube-download-complete", {
                vidId
            })
            return {
                success: true,
                fileName: file,
                message: "file is already downloaded"
            }
        }

        // https://www.youtube.com/watch?v=VDdLF1YubI0&list=RDVDdLF1YubI0&start_radio=1
        //? clean url
        const clearUrl = cleanYoutubeUrl(url)
        if (!clearUrl) return {
            success: false,
            message: "the url is invalid"
        }
        const subprocess = youtubedl.exec(clearUrl, {
            noCheckCertificates: true,
            noWarnings: true,
            preferFreeFormats: true,
            addHeader: ["referer:youtube.com", "user-agent:googlebot"],
            output: `${basePath}/cache/youtube/${vidId}.%(ext)s`,
            newline: true
        })

        let lastSent = 0
        let downloading = ""
        subprocess.stdout?.on("data", (data) => {
            const line = data.toString()
            console.log(line)
            const matchDownload = line.match(/(\d+(?:\.\d+)?)%/)
            const matchFileName = line.match(/\[download\]\s+Destination:\s(.+)/)
            if (matchFileName) {
                downloading = matchFileName ? matchFileName[1].trim() : null
            }
            if (matchDownload) {
                const now = Date.now()
                if (now - lastSent < 500) return
                lastSent = now

                const progress = parseFloat(matchDownload[1])
                console.log("progress:", progress)

                event.sender.send("youtube-download-progress", {
                    downloading,
                    progress,
                    vidId
                })

                mainWindow.setProgressBar(progress / 100)
            }
        })

        subprocess.stderr?.on("data", (data) => {
            console.error(data.toString())
        })

        return new Promise((resolve, reject) => {
            subprocess.on("close", () => {
                console.log("Download complete")
                mainWindow.setProgressBar(-1)
                event.sender.send("youtube-download-complete", {
                    vidId
                })
                resolve({
                    success: true,
                    message: "download complete"
                })
            })

            subprocess.on("error", (err) => {
                console.error(err)
                mainWindow.setProgressBar(-1)
                reject({
                    success: false,
                    message: err.message
                })
            })
        })
    })


    ipcMain.handle("deleteCachedYoutubeVid", async (_, url: string) => {
        const vidId = getYouTubeVideoId(url)
        if (!vidId) {
            return {
                success: false,
                message: "failed to get id from youtube url"
            }
        }
        //TODO: check the file doesnt exist first
        const files = readdirSync(`${basePath}/cache/youtube/`)
        const file = files.find((file) => file.startsWith(vidId)) ? files.find((file) => file.startsWith(vidId)) : null
        if (file) {
            console.log("deleting file:", path.join(`${basePath}/cache/youtube/`, file))
            await fs.unlink(path.join(`${basePath}/cache/youtube/`, file))
            // TODO: here we delete the file
            return {
                success: true,
                message: "file is deleted"
            }
        }

        return {
            success: true,
            message: "file was not found"
        }
    })


    ipcMain.handle("checkCacheYoutubeVidExists", async (_, url: string) => {
        createDir("cache/youtube")
        const vidId = getYouTubeVideoId(url)
        if (!vidId) {
            return {
                success: false,
                message: "failed to get id from youtube url"
            }
        }
        //TODO: check the file doesnt exist first
        const files = readdirSync(`${basePath}/cache/youtube/`)
        console.log(`${basePath}/cache/youtube/`)
        const file = files.find((file) => file.startsWith(vidId)) ? files.find((file) => file.startsWith(vidId)) : null
        console.log(files)
        if (file) {
            return {
                success: true,
                fileName: file,
                message: "file exists"
            }
        } else {
            return {
                success: false,
                message: "file was not found"
            }
        }
    })



    ipcMain.handle("getLocalVideo", async (_, vidName: string) => {
        return `http://127.0.0.1:3232/videos/${encodeURIComponent(vidName)}`
    })

    ipcMain.handle("getLocalAudio", async (_, vidName: string) => {
        return `http://127.0.0.1:3232/audios/${encodeURIComponent(vidName)}`
    })
}
