/**
 * Tracks which bottom sheets are open. Sheets can stack (a postcard opens over a place details
 * sheet), so the stack decides paint order and which sheet reacts to Escape: only the top one.
 */
class SheetStack {
	ids = $state<symbol[]>([]);

	get depth(): number {
		return this.ids.length;
	}

	push(id: symbol): number {
		this.ids.push(id);
		return this.ids.length - 1;
	}

	remove(id: symbol) {
		const index = this.ids.indexOf(id);
		if (index >= 0) this.ids.splice(index, 1);
	}

	isTop(id: symbol): boolean {
		return this.ids[this.ids.length - 1] === id;
	}
}

export const sheetStack = new SheetStack();
