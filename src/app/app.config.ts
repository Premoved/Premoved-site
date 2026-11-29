import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import { AuthService } from './core/services/auth.service';
import { ThemeService } from './core/services/theme.service';
import { PreferencesStore } from './core/services/preferences.store';
import { TooltipService } from './core/browser/tooltip.service';
import { ReturnTarget } from './core/config/return-target';
import { TitleService } from './core/browser/title.service';

export const appConfig: ApplicationConfig = {
	providers: [
		provideBrowserGlobalErrorListeners(),
		provideRouter(
			routes,
			withComponentInputBinding(),
			withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
		),
		// errorInterceptor must be outer: otherwise authInterceptor's refreshed 401 never reaches it as an ApiError.
		provideHttpClient(withInterceptors([errorInterceptor, authInterceptor])),
		provideAppInitializer(() => {
			inject(ReturnTarget).init();
			inject(ThemeService).init();
			inject(PreferencesStore).init();
			inject(TooltipService).init();
			inject(TitleService).init();
			return inject(AuthService).restoreSession();
		}),
	],
};
