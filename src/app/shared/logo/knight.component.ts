import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { KNIGHT_MARKUP, KNIGHT_VIEWBOX } from './brand-svg';

export type Product = keyof typeof KNIGHT_MARKUP;

let instances = 0;

/** Inline, so its colours follow the theme (--knight-<product>, --logo-cutout). */
@Component({
	selector: 'app-knight',
	template: `<svg
		xmlns="http://www.w3.org/2000/svg"
		[attr.viewBox]="viewBox"
		aria-hidden="true"
		[innerHTML]="markup()"
	></svg>`,
	styles: `
		:host {
			display: inline-block;
			aspect-ratio: 74 / 141;
		}
		svg {
			display: block;
			width: 100%;
			height: 100%;
			overflow: visible;
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KnightComponent {
	readonly product = input.required<Product>();
	readonly viewBox = KNIGHT_VIEWBOX;
	private readonly sanitizer = inject(DomSanitizer);
	// Ids are referenced by masks and clip paths: each copy on the page gets its own.
	private readonly suffix = `k${++instances}`;

	readonly markup = computed<SafeHtml>(() => {
		const own = KNIGHT_MARKUP[this.product()].replace(/(id="|url\(#)([\w-]+)/g, `$1$2-${this.suffix}`);
		// Our own markup, generated from the logo sources: nothing from the user or the network.
		return this.sanitizer.bypassSecurityTrustHtml(own);
	});
}
