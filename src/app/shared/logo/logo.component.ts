import { ChangeDetectionStrategy, Component } from '@angular/core';
import { KnightComponent } from './knight.component';

/**
 * The Premoved logo: the three product knights in a row, apart, PremovedPrep's first. Its height is --logo-h;
 * colours follow the theme (see KnightComponent).
 */
@Component({
	selector: 'app-logo',
	imports: [KnightComponent],
	template: `
		<app-knight product="prep" />
		<app-knight product="tactics" />
		<app-knight product="drill" />
	`,
	styles: `
		:host {
			--logo-h: 34px;
			display: inline-flex;
			align-items: flex-end;
			height: var(--logo-h);
		}
		app-knight {
			position: relative;
			height: var(--logo-h);
			/* A gap of 6% of a knight's width between the knights, as in the logo files. */
			margin-right: calc(var(--logo-h) * 0.0315);
		}
		app-knight:nth-child(1) {
			z-index: 3;
		}
		app-knight:nth-child(2) {
			z-index: 2;
		}
		app-knight:nth-child(3) {
			margin-right: 0;
			z-index: 1;
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogoComponent {}
