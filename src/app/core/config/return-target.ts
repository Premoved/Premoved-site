import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

const KEY = 'premoved.return';

/**
 * Where to send the user back to: a product page (tactics.premoved.com/…, prep.premoved.com/…) passed as
 * `?return=` to /login, /register, /logout or /account. Kept for the browser tab, so it survives the hops
 * through Create an account, the email confirmation and Forgotten password. Anything that is not a
 * premoved.com address is ignored.
 */
@Injectable({ providedIn: 'root' })
export class ReturnTarget {
	init(): void {
		const asked = new URL(location.href).searchParams.get('return');
		if (asked !== null && allowed(asked)) {
			try {
				sessionStorage.setItem(KEY, asked);
			} catch {
				// Storage blocked: the return still works for this page.
				this.fallback = asked;
			}
		}
	}

	private fallback: string | null = null;

	/** The product page to go back to, or null. */
	url(): string | null {
		let stored: string | null = this.fallback;
		try {
			stored = sessionStorage.getItem(KEY) ?? stored;
		} catch {
			// Storage blocked.
		}
		return stored !== null && allowed(stored) ? stored : null;
	}

	/** The product's name, for "Back to PremovedTactics". */
	label(): string | null {
		const url = this.url();
		if (url === null) return null;
		const host = new URL(url).hostname;
		if (host.startsWith('tactics.')) return 'PremovedTactics';
		if (host.startsWith('prep.')) return 'PremovedPrep';
		if (host.startsWith('drill.')) return 'PremovedDrill';
		return 'Premoved';
	}

	/** Leaves for the product page, if there is one; returns false when there is none. */
	go(): boolean {
		const url = this.url();
		if (url === null) return false;
		this.clear();
		location.assign(url);
		return true;
	}

	clear(): void {
		this.fallback = null;
		try {
			sessionStorage.removeItem(KEY);
		} catch {
			// Storage blocked.
		}
	}
}

function allowed(value: string): boolean {
	try {
		const url = new URL(value);
		if (url.protocol !== 'https:' && !(url.protocol === 'http:' && !environment.production)) return false;
		return environment.returnHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
	} catch {
		return false;
	}
}
