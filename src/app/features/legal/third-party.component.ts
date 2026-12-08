import { HttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Block, parseNotices } from './markdown-notices';

interface Source {
	readonly id: string;
	readonly label: string;
	/** The THIRD-PARTY.md each app's build publishes beside itself. */
	readonly url: string;
	readonly repo: string;
}

const SOURCES: readonly Source[] = [
	{
		id: 'site',
		label: 'premoved.com',
		url: '/licenses/THIRD-PARTY.md',
		repo: 'https://github.com/Premoved/Premoved-site',
	},
	{
		id: 'prep',
		label: 'PremovedPrep',
		url: 'https://prep.premoved.com/licenses/THIRD-PARTY.md',
		repo: 'https://github.com/Premoved/PremovedPrep',
	},
	{
		id: 'tactics',
		label: 'PremovedTactics',
		url: 'https://tactics.premoved.com/licenses/THIRD-PARTY.md',
		repo: 'https://github.com/Premoved/PremovedTactics',
	},
	{
		id: 'drill',
		label: 'PremovedDrill',
		url: 'https://drill.premoved.com/licenses/THIRD-PARTY.md',
		repo: 'https://github.com/Premoved/PremovedDrill',
	},
];

/**
 * The third-party material of every Premoved app, one tab each: each app's licenses/THIRD-PARTY.md, read
 * from the app itself (its build publishes it), drawn as a page rather than raw Markdown.
 */
@Component({
	selector: 'app-third-party',
	standalone: true,
	imports: [NgTemplateOutlet],
	templateUrl: './third-party.component.html',
	styleUrl: './legal-page.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThirdPartyComponent {
	private readonly http = inject(HttpClient);

	readonly sources = SOURCES;
	readonly source = signal<Source>(SOURCES[0]);
	readonly notices = signal<readonly Block[] | null>(null);
	readonly failed = signal(false);

	private readonly cache = new Map<string, readonly Block[]>();

	constructor() {
		const asked = new URL(location.href).searchParams.get('app');
		this.show(SOURCES.find((source) => source.id === asked) ?? SOURCES[0]);
	}

	show(source: Source): void {
		this.source.set(source);
		this.failed.set(false);
		const known = this.cache.get(source.id);
		if (known) {
			this.notices.set(known);
			return;
		}
		this.notices.set(null);
		this.http.get(source.url, { responseType: 'text' }).subscribe({
			next: (text) => {
				const blocks = parseNotices(text);
				this.cache.set(source.id, blocks);
				if (this.source() === source) this.notices.set(blocks);
			},
			error: () => {
				if (this.source() === source) this.failed.set(true);
			},
		});
	}
}
