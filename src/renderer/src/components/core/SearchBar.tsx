import { Portal } from "solid-js/web"
import { AiOutlineDown, AiOutlineUp } from 'solid-icons/ai'

export default () => {
    return (
        <Portal>
            <div class="flex flex-col absolute top-[60px] right-[12px] p-2 border bg-background space-y-2 w-100">
                <div class="flex space-x-2">
                    <input class="px-2 border border-primary outline-none flex-1" type="text" />
                    <div class="p-2 h-full aspect-square border border-transparent hover:border-primary bg-card cursor-pointer">
                        <AiOutlineUp />
                    </div>
                    <div class="p-2 h-full aspect-square border border-transparent hover:border-primary bg-card cursor-pointer">
                        <AiOutlineDown />
                    </div>
                </div>
                <div>
                    show the boards that have the text you want with thier name and icon and the children under it with an indent, pressing the child selectes that node, clicking the board takes you to the board
                </div>
            </div>
        </Portal>
    )
}
