import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { SKIP_SESSION_RETRY, readAccessToken } from '../auth/access-token';
import { SessionService } from '../auth/session.service';
import { environment } from '../../../environments/environment';

// Runs inside errorInterceptor, so a 401 it recovers by refreshing never becomes an ApiError.
export const authInterceptor: HttpInterceptorFn = (req, next) => {
	// The token goes only to the API. Anything else (the apps' notices on the Third-party page) is sent
	// without it: an Authorization header would also make the browser ask the other site first (CORS
	// preflight), which a static site does not answer, so the request would fail for anyone logged in.
	if (!req.url.startsWith(`${environment.apiBaseUrl}/`)) {
		return next(req);
	}
	const session = inject(SessionService);

	return next(withToken(req, readAccessToken())).pipe(
		catchError((error: unknown) => {
			const recoverable =
				error instanceof HttpErrorResponse && error.status === 401 && !req.context.get(SKIP_SESSION_RETRY);
			if (!recoverable) {
				return throwError(() => error);
			}

			// renew() shares one in-flight refresh, so concurrent 401s trigger a single call.
			return session
				.renew()
				.pipe(switchMap((token) => (token === null ? throwError(() => error) : next(withToken(req, token)))));
		}),
	);
};

function withToken(req: HttpRequest<unknown>, token: string | null): HttpRequest<unknown> {
	return token === null ? req : req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
}
