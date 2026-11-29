import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { ThemeService } from '../core/services/theme.service';
import { LogoComponent } from '../shared/logo/logo.component';
import { environment } from '../../environments/environment';

/** The header and footer of premoved.com: the home page, the account and the legal pages. */
@Component({
	selector: 'app-site-layout',
	standalone: true,
	imports: [RouterOutlet, RouterLink, LogoComponent],
	templateUrl: './site-layout.component.html',
	styleUrl: './site-layout.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteLayoutComponent {
	readonly auth = inject(AuthService);
	readonly theme = inject(ThemeService);
	readonly contactEmail = environment.contactEmail;
	readonly sourceCodeUrl = environment.sourceCodeUrl;
	readonly supportUrl = environment.supportUrl;
}
