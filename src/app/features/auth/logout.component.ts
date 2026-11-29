import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { SessionService } from '../../core/auth/session.service';
import { PreferencesStore } from '../../core/services/preferences.store';
import { ReturnTarget } from '../../core/config/return-target';

/** premoved.com/logout?return=…: signs out of every Premoved app in this browser, then goes back. */
@Component({
	selector: 'app-logout',
	standalone: true,
	template: `<p class="signing-out">Signing out…</p>`,
	styles: `
		.signing-out {
			margin: 4rem auto;
			text-align: center;
			color: var(--text-muted);
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LogoutComponent {
	constructor() {
		const auth = inject(AuthService);
		const router = inject(Router);
		const back = inject(ReturnTarget);
		const leave = () => {
			if (!back.go()) void router.navigateByUrl('/');
		};
		if (!auth.isLoggedIn()) {
			leave();
			return;
		}
		inject(PreferencesStore).flush();
		// Waits for the server to clear the session cookie, so the product does not find it still there.
		inject(SessionService).end().subscribe({ complete: leave, error: leave });
	}
}
