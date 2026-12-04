import { cleanup, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import Welcome from './Welcome.svelte';

afterEach(cleanup);

describe('Welcome.svelte', () => {
	it('renders greetings for host and guest', () => {
		render(Welcome, { host: 'SvelteKit', guest: 'Vitest' });

		expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Hello, SvelteKit!');
		expect(screen.getByText('Hello, Vitest!')).toBeTruthy();
	});
});
