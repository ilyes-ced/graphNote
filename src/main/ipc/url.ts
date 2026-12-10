import { ipcMain, net } from "electron";
import { downloadImage } from "../utils/images";
import { access } from "fs/promises"
import { constants } from "fs"
import { createHash } from "crypto"
import { downloadCacheImage, extractYouTubeDescription } from "../utils/youtube";
import * as cheerio from "cheerio"
import { basePath } from "../config/paths";
import path from "path";
import fs from "fs/promises"


export function registerUrlIpc() {
    ipcMain.handle("downloadUrlImage", async (_, { url }) => ({
        success: true, path: await downloadImage(url),
    }))


    // duplicated in Url.tsx in the frontend
    type MetaData = {
        title: string
        description: string
        image: ArrayBuffer
        favicon: ArrayBuffer
    }

    function isRedditUrl(url) {
        const h = new URL(url).hostname.replace(/^www\./, "")
        return h === "reddit.com" || h.endsWith(".reddit.com") || h === "redd.it"
    }

    ipcMain.handle("scrapeUrl", async (_, data: { url: string; cache: boolean }): Promise<MetaData> => {
        const { url, cache } = data
        try {
            //TODO: before anything check if this url is alredy cached
            const urlHashed = createHash("sha256").update(url).digest("hex").slice(0, 16)
            const filePath = `${basePath}/cache/urls/${urlHashed}/${urlHashed}.json`
            let exists = true
            try {
                await access(filePath, constants.F_OK)
            } catch {
                exists = false
            }

            if (exists) {
                const json = JSON.parse(await fs.readFile(`${basePath}/cache/urls/${urlHashed}/${urlHashed}.json`, "utf-8"))

                const files = await fs.readdir(`${basePath}/cache/urls/${urlHashed}`)
                const image = files.find((file) => path.parse(file).name === "image")
                const favicon = files.find((file) => path.parse(file).name === "favicon")

                const imageBuffer = image ? await fs.readFile(`${basePath}/cache/urls/${urlHashed}/${image}`) : new ArrayBuffer(0)
                const faviconBuffer = favicon ? await fs.readFile(`${basePath}/cache/urls/${urlHashed}/${favicon}`) : new ArrayBuffer(0)

                return { title: json.title, description: json.description, image: imageBuffer, favicon: faviconBuffer }
            }

            const res = await fetch(url, {
                headers: {
                    // "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " + "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                    //"User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
                    //"User-Agent": "Twitterbot/1.0",
                    "User-Agent": "TelegramBot (like TwitterBot)",
                    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
                    "Accept-Language": "en-US,en;q=0.9"
                }
            })

            if (!res.ok) throw new Error(`HTTP error: ${res.status}`)

            const html = await res.text()
            const $ = cheerio.load(html)
            // fs.writeFile("debug.html", $.html())


            let title =
                $("meta[property='og:title']").attr("content") || $("meta[name='twitter:title']").attr("content") || $("title").text() || "placeholder"

            let description =
                $("meta[property='og:description']").attr("content") ||
                $("meta[name='twitter:description']").attr("content") ||
                $("meta[name='description']").attr("content") ||
                "placeholder"

            let image =
                $("meta[property='og:image']").attr("content") ||
                $("meta[name='twitter:image']").attr("content") ||
                $("link[rel='image_src']").attr("href") ||
                $("img").first().attr("src") ||
                "placeholder.png"

            if (isRedditUrl(url)) {
            }


            let favicon =
                $("link[rel='icon']").attr("href") ||
                $("link[rel='shortcut icon']").attr("href") ||
                $("link[rel='apple-touch-icon']").attr("href") ||
                "placeholder.png"

            const hostname = new URL(url).hostname.replace(/^www\./, "")
            if (hostname === "youtube.com" || hostname === "m.youtube.com" || hostname === "youtu.be") {
                const full = extractYouTubeDescription(html)
                console.log("extractYouTubeDescriptionextractYouTubeDescriptionextractYouTubeDescription")
                console.log(full)
                if (full) description = full
            }


            // Normalize relative URLs
            const baseUrl = new URL(url)

            if (image && !image.startsWith("http")) {
                image = new URL(image, baseUrl).toString()
            }
            if (favicon && !favicon.startsWith("http")) {
                favicon = new URL(favicon, baseUrl).toString()
            }

            if (cache) {
                const urlHash = createHash("sha256").update(url).digest("hex").slice(0, 16)
                const imagePath = await downloadCacheImage(image, image, urlHash, "image")
                const faviconPath = await downloadCacheImage(favicon, favicon, urlHash, "favicon")
                const json = JSON.stringify(
                    {
                        title: title,
                        description: description
                    },
                    null,
                    2
                )
                console.log(json)
                await fs.writeFile(`${basePath}/cache/urls/${urlHash}/${urlHash}.json`, json, "utf-8")

                const imageBuffer = imagePath != null ? await fs.readFile(imagePath) : new ArrayBuffer(10)
                const faviconBuffer = faviconPath != null ? await fs.readFile(faviconPath) : new ArrayBuffer(10)
                return { title, description, image: imageBuffer, favicon: faviconBuffer }
            }

            //TODO: change to return the buffer data for image not urls
            console.log("pppppppppppppppppppppppppppppppppppppppppppppppp")
            console.log("pppppppppppppppppppppppppppppppppppppppppppppppp")
            console.log("pppppppppppppppppppppppppppppppppppppppppppppppp")
            console.log(description)
            console.log("pppppppppppppppppppppppppppppppppppppppppppppppp")
            console.log("pppppppppppppppppppppppppppppppppppppppppppppppp")
            console.log("pppppppppppppppppppppppppppppppppppppppppppppppp")
            return { title, description, image: new ArrayBuffer(10), favicon: new ArrayBuffer(10) }
        } catch (err) {
            console.error("scrapeUrl failed:", url, err)

            return {
                title: "placeholder",
                description: "placeholder",
                image: new ArrayBuffer(10),
                favicon: new ArrayBuffer(10)
            }
        }
    })
}
