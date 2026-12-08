import { saveChanges } from "../../shared/utils"
import { setStore, store } from "../../shared/store"

export default () => {
	const classes = "cursor-pointer border border-border bg-background hover:border-primary hover:bg-card px-4 py-2 pointer-events-auto"

	function Zoom(zoom: number) {
		let scale = store.viewport.scale

		if (zoom > 0) {
			if (scale >= 1.5) return
			scale += 0.1
		} else {
			if (scale <= 0.75) return
			scale -= 0.1
		}
		setStore("viewport", {
			scale: scale
		})

		saveChanges()
	}

	return (
		<div id="controls" class="flex flex-row items-center justify-center z-50">
			<div onClick={() => Zoom(-1)} class={classes}>
				-
			</div>
			<div class={classes}>{Math.round(store.viewport.scale * 100)}%</div>
			<div onClick={() => Zoom(1)} class={classes}>
				+
			</div>
		</div>
	)
}
