import { ChangeDetectionStrategy, Component, HostListener, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionSummary } from '../../core/models/user.model';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PreferencesStore } from '../../core/services/preferences.store';
import { PasswordRevealDirective } from '../../shared/password-reveal/password-reveal.directive';
import { FormValidationDirective } from '../../shared/form-validation/form-validation.directive';
import { ReturnTarget } from '../../core/config/return-target';
import { RecoveryCodeComponent } from './recovery-code.component';

const MIN_PASSWORD = 8;

// Not a hash limit: the server only ever sees a fixed-length KDF output, never the raw password.
const MAX_PASSWORD = 200;

const RELATIVE = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const UNITS: readonly (readonly [Intl.RelativeTimeFormatUnit, number])[] = [
	['second', 60],
	['minute', 60],
	['hour', 24],
	['day', 30],
	['month', 12],
];

/**
 * premoved.com/account: the one account of every Premoved app. Username, email, password, recovery code,
 * active sessions and deletion, as PremovedPrep's Settings had them; each product links here.
 */
@Component({
	selector: 'app-account-page',
	standalone: true,
	imports: [RouterLink, PasswordRevealDirective, RecoveryCodeComponent, FormValidationDirective],
	templateUrl: './account-page.component.html',
	styleUrl: './account-page.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccountPageComponent {
	readonly auth = inject(AuthService);
	readonly back = inject(ReturnTarget);
	private readonly prefs = inject(PreferencesStore);
	private readonly router = inject(Router);
	private readonly notify = inject(NotificationService);

	// The date only; the recovery code itself is never held here, since nothing stores it.
	private readonly vaultUpdatedAt = signal<string | null>(null);

	readonly recoveryCodeCreated = computed(() => {
		const at = this.vaultUpdatedAt();
		return at === null ? 'Not created yet' : `Created ${formatDay(at)}`;
	});

	readonly editingUsername = signal(false);
	readonly usernameDraft = signal('');
	readonly usernameBusy = signal(false);
	readonly usernameError = signal('');

	readonly usernameValid = computed(() => {
		const value = this.usernameDraft().trim();
		return value.length >= 3 && value.length <= 32 && /^[A-Za-z0-9_-]+$/.test(value);
	});

	readonly editingPassword = signal(false);
	readonly currentPassword = signal('');
	readonly newPassword = signal('');
	readonly confirmPassword = signal('');
	readonly passwordBusy = signal(false);
	readonly passwordError = signal('');
	readonly passwordDone = signal('');

	readonly passwordProblem = computed(() => {
		const next = this.newPassword();
		const confirm = this.confirmPassword();

		if (next.length > 0 && next.length < MIN_PASSWORD) {
			return `Use at least ${MIN_PASSWORD} characters.`;
		}
		if (next.length > MAX_PASSWORD) {
			return `That is longer than the ${MAX_PASSWORD}-character limit.`;
		}
		if (confirm.length > 0 && confirm !== next) {
			return 'The two new passwords do not match.';
		}
		if (next.length > 0 && next === this.currentPassword()) {
			return 'That is the password you already have.';
		}
		return '';
	});

	readonly passwordReady = computed(
		() =>
			this.currentPassword().length > 0 &&
			this.newPassword().length >= MIN_PASSWORD &&
			this.confirmPassword() === this.newPassword() &&
			this.passwordProblem() === '',
	);

	readonly sessions = signal<readonly SessionSummary[]>([]);
	readonly sessionsLoaded = signal(false);
	readonly sessionsError = signal('');
	readonly sessionBusy = signal<number | null>(null);
	readonly othersBusy = signal(false);

	readonly hasOtherSessions = computed(() => this.sessions().some((session) => !session.current));

	readonly deleting = signal(false);
	readonly deleteConfirm = signal('');
	readonly deleteBusy = signal(false);
	readonly deleteError = signal('');

	// Exact match, not a checkbox: typing the visible username is the deliberate confirmation step.
	readonly deleteReady = computed(() => {
		const username = this.auth.currentUser()?.username;
		return username !== undefined && this.deleteConfirm().trim() === username;
	});

	constructor() {
		this.refresh();
		this.refreshRecoveryCodeDate();
	}

	goBack(): void {
		this.back.go();
	}

	@HostListener('window:focus')
	refresh(): void {
		if (!this.auth.isLoggedIn()) return;
		this.loadSessions();
	}

	startDelete(): void {
		this.deleteConfirm.set('');
		this.deleteError.set('');
		this.deleting.set(true);
	}

	cancelDelete(): void {
		this.deleting.set(false);
		this.deleteConfirm.set('');
		this.deleteError.set('');
	}

	loadSessions(): void {
		if (!this.auth.isLoggedIn()) return;

		this.auth.sessions().subscribe({
			next: (list) => {
				this.sessions.set(list);
				this.sessionsLoaded.set(true);
				this.sessionsError.set('');
			},
			error: (err: Error) => {
				this.sessionsLoaded.set(true);
				this.sessionsError.set(err.message);
			},
		});
	}

	endSession(session: SessionSummary): void {
		if (this.sessionBusy() !== null) return;

		if (session.current) {
			this.signOutHere();
			return;
		}

		this.sessionBusy.set(session.id);
		this.sessionsError.set('');
		this.auth.endSession(session.id).subscribe({
			next: () => {
				this.sessionBusy.set(null);
				this.loadSessions();
			},
			error: (err: Error) => {
				this.sessionBusy.set(null);
				this.sessionsError.set(err.message);
			},
		});
	}

	private signOutHere(): void {
		this.prefs.flush();
		// Ending the current session signs out and clears local auth state, not only the server row.
		this.auth.logout();
		void this.router.navigateByUrl('/');
	}

	endOtherSessions(): void {
		if (this.othersBusy()) return;

		this.othersBusy.set(true);
		this.sessionsError.set('');
		this.auth.endOtherSessions().subscribe({
			next: () => {
				this.othersBusy.set(false);
				this.loadSessions();
				this.notify.info('Every other browser has been signed out.');
			},
			error: (err: Error) => {
				this.othersBusy.set(false);
				this.sessionsError.set(err.message);
			},
		});
	}

	since(iso: string): string {
		const then = Date.parse(iso);
		if (Number.isNaN(then)) {
			return 'at an unknown time';
		}

		let value = (then - Date.now()) / 1000;
		for (const [unit, span] of UNITS) {
			if (Math.abs(value) < span) {
				return RELATIVE.format(Math.round(value), unit);
			}
			value /= span;
		}
		return RELATIVE.format(Math.round(value), 'year');
	}

	confirmDelete(): void {
		if (!this.deleteReady() || this.deleteBusy()) return;

		this.deleteBusy.set(true);
		this.deleteError.set('');
		this.auth.deleteAccount(this.deleteConfirm().trim()).subscribe({
			next: () => {
				this.deleteBusy.set(false);
				this.deleting.set(false);
				// The account is gone: nothing left to save the board choices to.
				this.prefs.discard();
				this.auth.logout();
				void this.router.navigateByUrl('/');
				this.notify.info('Your account and everything in it have been deleted.');
			},
			error: (err: Error) => {
				this.deleteBusy.set(false);
				this.deleteError.set(err.message);
			},
		});
	}

	startUsernameEdit(): void {
		this.usernameDraft.set(this.auth.currentUser()?.username ?? '');
		this.usernameError.set('');
		this.editingUsername.set(true);
	}

	cancelUsernameEdit(): void {
		this.editingUsername.set(false);
		this.usernameError.set('');
	}

	submitUsername(): void {
		if (!this.usernameValid() || this.usernameBusy()) return;

		const wanted = this.usernameDraft().trim();
		if (wanted === this.auth.currentUser()?.username) {
			this.cancelUsernameEdit();
			return;
		}

		this.usernameBusy.set(true);
		this.usernameError.set('');
		this.auth.changeUsername(wanted).subscribe({
			next: () => {
				this.usernameBusy.set(false);
				this.editingUsername.set(false);
			},
			error: (err: Error) => {
				this.usernameBusy.set(false);
				this.usernameError.set(err.message);
			},
		});
	}

	togglePasswordForm(): void {
		const opening = !this.editingPassword();
		this.editingPassword.set(opening);
		if (!opening) {
			this.clearPasswordFields();
		}
		this.passwordDone.set('');
		this.passwordError.set('');
	}

	submitPassword(): void {
		if (!this.passwordReady() || this.passwordBusy()) return;

		this.passwordBusy.set(true);
		this.passwordError.set('');
		this.auth.changePassword(this.currentPassword(), this.newPassword()).subscribe({
			next: () => {
				this.passwordBusy.set(false);
				this.clearPasswordFields();
				this.editingPassword.set(false);
				this.passwordDone.set('Your password has been changed. Any other device is now signed out.');
				this.loadSessions();
			},
			error: (err: Error) => {
				this.passwordBusy.set(false);
				this.passwordError.set(err.message);
			},
		});
	}

	clearPasswordNotice(): void {
		if (this.passwordError() !== '') this.passwordError.set('');
		if (this.passwordDone() !== '') this.passwordDone.set('');
	}

	private clearPasswordFields(): void {
		this.currentPassword.set('');
		this.newPassword.set('');
		this.confirmPassword.set('');
	}

	private refreshRecoveryCodeDate(): void {
		if (!this.auth.isLoggedIn()) return;
		this.auth.vaultSummary().subscribe({
			next: (vault) => this.vaultUpdatedAt.set(vault.updatedAt ?? vault.createdAt),
			// A nicety; failing to show the date isn't worth surfacing as an error.
			error: () => this.vaultUpdatedAt.set(null),
		});
	}
}

function formatDay(iso: string): string {
	const at = new Date(iso);
	return Number.isNaN(at.getTime())
		? 'recently'
		: at.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
