import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, OnDestroy, signal, viewChild } from '@angular/core';
import { KnightComponent } from '../../shared/logo/knight.component';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';

interface Product {
	readonly key: 'prep' | 'tactics' | 'drill';
	readonly name: string;
	readonly host: string;
	readonly url: string | null;
	readonly badge: string;
	readonly desc: string;
	readonly more: string;
}

const PRODUCTS: readonly Product[] = [
	{
		key: 'prep',
		name: 'PremovedPrep',
		host: 'prep.premoved.com',
		url: 'https://prep.premoved.com',
		badge: 'Live',
		desc: 'Explore database games, study opponents and build repertoires.',
		more: 'PremovedPrep is a free platform for chess analysis, exploring database games, studying opponents and building repertoires. An all in one tournament preparation tool for chess players.',
	},
	{
		key: 'tactics',
		name: 'PremovedTactics',
		host: 'tactics.premoved.com',
		url: 'https://tactics.premoved.com',
		badge: 'New',
		desc: 'Find the forced sequence and premove the entire solution.',
		more: 'PremovedTactics is a free puzzle trainer for forced combinations. The solution for every puzzle is a line the opponent cannot escape, so all of it can be played in advance.',
	},
	{
		key: 'drill',
		name: 'PremovedDrill',
		host: 'drill.premoved.com',
		url: null,
		badge: 'Soon',
		desc: 'Train your repertoire lines by repetition, until you know them by heart. Synced with PremovedPrep.',
		more: 'PremovedDrill is a free repertoire trainer, synced with PremovedPrep, enabling you to learn and practice your lines through repetition.',
	},
];

// The logo: three knights on one ellipse seen from the front. In front facing right, behind on the right
// facing right, behind on the left facing left. A knight that has to face the other way lifts off in a small
// jump (the knight's move) and turns in the air: it narrows and swaps sides at its narrowest.
const ELLIPSE = { rx: 148, rz: 127, cz: -87 };
const PLACES = [
	{ angle: 0, face: 1, light: 1 },
	{ angle: 120, face: 1, light: 0.84 },
	{ angle: 240, face: -1, light: 0.84 },
];
const DURATION = 1100;
const STEPS = 24;
const AUTO_MS = 6000;
const HOP_PX = 70;
// The knights are drawn for a stage this tall; the stage follows the window's height, and the knights with it.
const STAGE_PX = 400;

@Component({
	selector: 'app-home',
	standalone: true,
	imports: [RouterLink, KnightComponent],
	templateUrl: './home.component.html',
	styleUrl: './home.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent implements AfterViewInit, OnDestroy {
	readonly products = PRODUCTS;
	readonly active = signal(0);
	readonly supportUrl = environment.supportUrl;

	private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
	private knights: HTMLElement[] = [];
	private shown = 0;
	private running: Animation[] = [];
	private timer: ReturnType<typeof setInterval> | null = null;
	private dragging = false;
	private lastX = 0;
	private dragged = 0;
	private readonly reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

	private resize: ResizeObserver | null = null;

	ngAfterViewInit(): void {
		const stage = this.stage().nativeElement;
		this.knights = Array.from(stage.querySelectorAll<HTMLElement>('.c-knight'));
		this.place(this.shown);
		this.restartAuto();
		// The hero fits the window: the logo shrinks with the stage.
		this.resize = new ResizeObserver(() => {
			const scale = Math.min(1.25, stage.clientHeight / STAGE_PX, stage.clientWidth / 420);
			stage.style.setProperty('--stage-scale', scale.toFixed(3));
		});
		this.resize.observe(stage);
	}

	ngOnDestroy(): void {
		this.resize?.disconnect();
		this.stopAuto();
		this.running.forEach((animation) => animation.cancel());
	}

	select(index: number): void {
		const next = ((index % 3) + 3) % 3;
		this.active.set(next);
		this.show(next);
	}

	choose(index: number): void {
		this.select(index);
		this.restartAuto();
	}

	pointerDown(event: PointerEvent): void {
		this.dragging = true;
		this.lastX = event.clientX;
		this.dragged = 0;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		this.stopAuto();
	}

	pointerMove(event: PointerEvent): void {
		if (!this.dragging) return;
		this.dragged += event.clientX - this.lastX;
		this.lastX = event.clientX;
		if (Math.abs(this.dragged) > 70) {
			this.select(this.active() + (this.dragged > 0 ? -1 : 1));
			this.dragged = 0;
		}
	}

	pointerUp(): void {
		if (!this.dragging) return;
		this.dragging = false;
		this.dragged = 0;
		this.restartAuto();
	}

	private placeOf(i: number, k: number): number {
		return (i - k + 3) % 3;
	}

	private place(k: number): void {
		this.knights.forEach((element, i) => {
			const place = PLACES[this.placeOf(i, k)];
			element.style.transform = transformAt(place.angle);
			element.style.filter = `brightness(${place.light})`;
			side(element, 'right').style.opacity = place.face > 0 ? '1' : '0';
			side(element, 'left').style.opacity = place.face > 0 ? '0' : '1';
		});
	}

	private show(k: number): void {
		if (k === this.shown || this.knights.length === 0) return;
		this.running.forEach((animation) => animation.finish());
		const forward = k === (this.shown + 1) % 3;
		const before = this.shown;
		this.running = [];
		this.knights.forEach((element, i) => {
			const from = PLACES[this.placeOf(i, before)];
			const to = PLACES[this.placeOf(i, k)];
			// Forward, every knight goes 120 degrees back round the ellipse; backward, the other way.
			const a0 = from.angle;
			const a1 = forward ? a0 - 120 : a0 + 120;
			const turns = from.face !== to.face;
			const box: Keyframe[] = [];
			const right: Keyframe[] = [];
			const left: Keyframe[] = [];
			for (let n = 0; n <= STEPS; n++) {
				const t = n / STEPS;
				const eased = ease(t);
				const angle = a0 + (a1 - a0) * eased;
				const light = from.light + (to.light - from.light) * eased;
				const turn = turns ? Math.min(1, Math.max(0, (eased - 0.4) / 0.2)) : 0;
				const squash = turns ? 1 - 0.45 * Math.sin(Math.PI * turn) : 1;
				const lift = turns ? HOP_PX * Math.sin(Math.PI * eased) : 0;
				box.push({ offset: t, transform: transformAt(angle, lift, squash), filter: `brightness(${light.toFixed(3)})` });
				// The sides swap at the narrowest point of the turn, never both at once.
				const swapped = turn >= 0.5 ? 1 : 0;
				const faceRight = from.face > 0 ? 1 - swapped : swapped;
				right.push({ offset: t, opacity: turns ? faceRight : from.face > 0 ? 1 : 0 });
				left.push({ offset: t, opacity: turns ? 1 - faceRight : from.face > 0 ? 0 : 1 });
			}
			const options: KeyframeAnimationOptions = { duration: DURATION, fill: 'forwards' };
			this.running.push(element.animate(box, options));
			this.running.push(side(element, 'right').animate(right, options));
			this.running.push(side(element, 'left').animate(left, options));
		});
		this.shown = k;
		for (const animation of this.running) {
			animation.finished
				.then(() => {
					animation.commitStyles();
					animation.cancel();
				})
				.catch(() => undefined);
		}
	}

	private stopAuto(): void {
		if (this.timer !== null) clearInterval(this.timer);
		this.timer = null;
	}

	private restartAuto(): void {
		this.stopAuto();
		if (!this.reduce) this.timer = setInterval(() => this.select(this.active() + 1), AUTO_MS);
	}
}

function side(element: HTMLElement, which: 'left' | 'right'): HTMLElement {
	return element.querySelector<HTMLElement>(`.${which}`)!;
}

function transformAt(angle: number, lift = 0, squash = 1): string {
	const r = (angle * Math.PI) / 180;
	const x = ELLIPSE.rx * Math.sin(r);
	const z = ELLIPSE.cz + ELLIPSE.rz * Math.cos(r);
	return `translate3d(${x.toFixed(1)}px, ${(-lift).toFixed(1)}px, ${z.toFixed(1)}px) scaleX(${squash.toFixed(3)})`;
}

function ease(t: number): number {
	return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
