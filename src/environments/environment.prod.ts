export const environment = {
	production: true,
	// Same site as every product (*.premoved.com), so the refresh cookie is first-party for all of them.
	apiBaseUrl: 'https://api.premoved.com/api',
	contactEmail: 'contact@premoved.com',
	supportUrl: 'https://buymeacoffee.com/premoved',
	sourceCodeUrl: 'https://github.com/Premoved/Premoved-site',
	// The products a sign-in, a sign-out or "Continue without an account" may send the user back to.
	returnHosts: ['premoved.com'],
	umbrella: null as null | { siteUrl: string; accountUrl: string; termsUrl: string; privacyUrl: string },
};
