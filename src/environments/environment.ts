export const environment = {
	production: false,
	// Uses the page's hostname, not localhost, so the dev server is reachable over LAN from mobile.
	apiBaseUrl: `${location.protocol}//${location.hostname}:8080/api`,
	contactEmail: 'contact@premoved.com',
	supportUrl: 'https://buymeacoffee.com/premoved',
	sourceCodeUrl: 'https://github.com/Premoved/Premoved-site',
	// The products a sign-in, a sign-out or "Continue without an account" may send the user back to.
	returnHosts: ['premoved.com', 'localhost', '127.0.0.1'],
	umbrella: null as null | { siteUrl: string; accountUrl: string; termsUrl: string; privacyUrl: string },
};
