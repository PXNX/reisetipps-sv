/**
 * A one-way request from another sheet to the map: "open this place". The map page can already
 * be mounted when the request arrives (the wishlist opens over it), so a URL change alone would
 * not re-run its restore logic. Every request bumps the token, so asking for the same place twice
 * still opens it.
 */
class FocusRequest {
	id = $state<string | null>(null);
	token = $state(0);

	request(id: string) {
		this.id = id;
		this.token += 1;
	}
}

export const focusRequest = new FocusRequest();
