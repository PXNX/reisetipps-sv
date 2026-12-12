/**
 * Global sheet state for the app shell. The mobile header and the desktop sidebar both open the
 * same sheets, so which one is showing lives here instead of inside either navigation.
 */
export type ShellSheet = 'wishlist' | 'settings' | 'passport' | 'suggest' | 'tour';

class Shell {
	active = $state<ShellSheet | null>(null);

	open(sheet: ShellSheet) {
		this.active = sheet;
	}

	close() {
		this.active = null;
	}

	isOpen(sheet: ShellSheet): boolean {
		return this.active === sheet;
	}
}

export const shell = new Shell();
