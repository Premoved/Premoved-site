import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

const KEY = 'premoved.return';

/** A product page passed as `?return=`, kept across the auth flow's own navigations. */
@Injectable({ providedIn: 'root' })
export class ReturnTarget {
	init(): void {
		const asked = new URL(location.href).searchParams.get('return');
		if (asked !== null && isAllowedReturn(asked)) {
			try {
				sessionStorage.setItem(KEY, asked);
			} catch {
				// Storage blocked: the return still works for this page.
				this.fallback = asked;
			}
		}
	}

	private fallback: string | null = null;

	url(): string | null {
		let stored: string | null = this.fallback;
		try {
			stored = sessionStorage.getItem(KEY) ?? stored;
		} catch {
			// Storage blocked.
		}
		return stored !== null && isAllowedReturn(stored) ? stored : null;
	}

	product(): 'prep' | 'tactics' | 'drill' | 'site' | null {
		const url = this.url();
		if (url === null) return null;
		const host = new URL(url).hostname;
		if (host.startsWith('tactics.')) return 'tactics';
		if (host.startsWith('prep.')) return 'prep';
		if (host.startsWith('drill.')) return 'drill';
		return 'site';
	}

	label(): string | null {
		const names = { prep: 'PremovedPrep', tactics: 'PremovedTactics', drill: 'PremovedDrill', site: 'Premoved' };
		const product = this.product();
		return product === null ? null : names[product];
	}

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

export function isAllowedReturn(value: string): boolean {
	try {
		const url = new URL(value);
		if (url.protocol !== 'https:' && !(url.protocol === 'http:' && !environment.production)) return false;
		return environment.returnHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
	} catch {
		return false;
	}
}
