import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

/** "Sign in · Premoved": each route's `data.title` in the browser tab. */
@Injectable({ providedIn: 'root' })
export class TitleService {
	private readonly router = inject(Router);
	private readonly route = inject(ActivatedRoute);
	private readonly title = inject(Title);

	init(): void {
		this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
			let route = this.route;
			while (route.firstChild) route = route.firstChild;
			const name = route.snapshot.data['title'] as string | undefined;
			this.title.setTitle(name ? `${name} · Premoved` : 'Premoved Apps — Chess, a move ahead');
		});
	}
}
