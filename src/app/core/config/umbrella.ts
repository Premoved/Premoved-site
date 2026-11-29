import { CanActivateFn } from '@angular/router';
import { environment } from '../../../environments/environment';

/** premoved.com is the umbrella itself: its account and legal pages are its own, so nothing redirects. */
export const UMBRELLA = environment.umbrella;

export function umbrellaRedirect(_page: 'termsUrl' | 'privacyUrl'): CanActivateFn {
	return () => true;
}
