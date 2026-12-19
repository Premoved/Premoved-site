import { isAllowedReturn } from './return-target';

// The return address is taken from the URL, so anything outside Premoved must be refused.
describe('isAllowedReturn', () => {
	it('allows the products', () => {
		expect(isAllowedReturn('https://tactics.premoved.com/puzzles')).toBe(true);
		expect(isAllowedReturn('https://premoved.com/')).toBe(true);
	});

	it('refuses other sites, including look-alikes', () => {
		expect(isAllowedReturn('https://example.com/')).toBe(false);
		expect(isAllowedReturn('https://premoved.com.example.com/')).toBe(false);
		expect(isAllowedReturn('https://notpremoved.com/')).toBe(false);
	});

	it('refuses other schemes and malformed values', () => {
		expect(isAllowedReturn('javascript:alert(1)')).toBe(false);
		expect(isAllowedReturn('//premoved.com/')).toBe(false);
		expect(isAllowedReturn('')).toBe(false);
	});
});
