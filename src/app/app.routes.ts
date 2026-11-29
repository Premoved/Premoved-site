import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { SiteLayoutComponent } from './layout/site-layout.component';
import { HomeComponent } from './features/home/home.component';
import { ReturnTarget } from './core/config/return-target';

/** "Continue without an account" on the sign-in pages: back to the app that sent the user, else home. */
const continueWithout: CanActivateFn = () => {
	if (inject(ReturnTarget).go()) return false;
	return inject(Router).parseUrl('/');
};

// Route `data.title` and `data.description` are set on the page by SeoService.
export const routes: Routes = [
	{
		path: 'login',
		loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
		data: { title: 'Sign in' },
	},
	{
		path: 'register',
		loadComponent: () => import('./features/auth/register.component').then((m) => m.RegisterComponent),
		data: { title: 'Create an account' },
	},
	{
		path: 'logout',
		loadComponent: () => import('./features/auth/logout.component').then((m) => m.LogoutComponent),
		data: { title: 'Sign out' },
	},
	{
		path: 'forgot-password',
		loadComponent: () => import('./features/auth/forgot-password.component').then((m) => m.ForgotPasswordComponent),
		data: { title: 'Forgotten password' },
	},
	{
		path: 'reset-password',
		loadComponent: () => import('./features/auth/reset-password.component').then((m) => m.ResetPasswordComponent),
		data: { title: 'Set a new password' },
	},
	{
		path: 'verify-email',
		loadComponent: () => import('./features/auth/verify-email.component').then((m) => m.VerifyEmailComponent),
		data: { title: 'Confirm your email' },
	},
	{ path: 'home', canActivate: [continueWithout], children: [] },
	{
		path: '',
		component: SiteLayoutComponent,
		children: [
			{ path: '', pathMatch: 'full', component: HomeComponent },
			{
				path: 'account',
				loadComponent: () => import('./features/account/account-page.component').then((m) => m.AccountPageComponent),
				data: { title: 'Account' },
			},
			{
				path: 'terms',
				loadComponent: () => import('./features/legal/terms.component').then((m) => m.TermsComponent),
				data: { title: 'Terms and Conditions' },
			},
			{
				path: 'privacy',
				loadComponent: () => import('./features/legal/privacy.component').then((m) => m.PrivacyComponent),
				data: { title: 'Privacy Policy' },
			},
			{
				path: 'third-party',
				loadComponent: () => import('./features/legal/third-party.component').then((m) => m.ThirdPartyComponent),
				data: { title: 'Third-party material' },
			},
		],
	},
	{ path: '**', redirectTo: '' },
];
