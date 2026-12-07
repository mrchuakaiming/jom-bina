/**
 * Component tests for the steward award-stamp page.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/svelte';

import AwardStampPage from '../../../src/routes/steward/award-stamp/+page.svelte';

afterEach(cleanup);

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* ---------------------------------------------------------------------- */

const MISSIONS = [
	{
		id: '60000000-0000-4000-8000-000000000001',
		title: 'Meet a Community',
		missionType: 'place visit'
	}
];

function renderAwardPage() {
	return render(AwardStampPage, {
		props: {
			data: {
				missions: MISSIONS,
				awardTokenPrefill: '',
				communityName: 'Mah Meri'
			},
			form: null
		}
	});
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* ---------------------------------------------------------------------- */

describe('/steward/award-stamp page', () => {
	it('renders the token field, mission select, and an enabled submit button', () => {
		renderAwardPage();

		expect(screen.getByRole('heading', { name: 'Award a stamp' })).toBeTruthy();
		expect(screen.getByLabelText('Passport token')).toBeTruthy();
		expect(screen.getByLabelText('Mission from your community')).toBeTruthy();

		const submit = screen.getByRole('button', { name: 'Award stamp' });
		expect((submit as HTMLButtonElement).disabled).toBe(false);
	});

	it('renders the QR scan confirmation when a token is prefilled', () => {
		render(AwardStampPage, {
			props: {
				data: {
					missions: MISSIONS,
					awardTokenPrefill: '1cb60ed8-042e-407d-b15e-3acd22914c07',
					communityName: 'Mah Meri'
				},
				form: null
			}
		});

		expect(screen.getByText('QR code scanned')).toBeTruthy();
		expect(
			screen.getByText(/1cb60ed8-042e-407d-b15e-3acd22914c07/)
		).toBeTruthy();
	});

	it('shows the success feedback returned by the award action', () => {
		renderAwardPage();
		// Re-render with a success form result.
		cleanup();
		render(AwardStampPage, {
			props: {
				data: {
					missions: MISSIONS,
					awardTokenPrefill: '',
					communityName: 'Mah Meri'
				},
				form: { ok: true, message: 'Stamp awarded successfully.' }
			}
		});

		expect(screen.getByRole('status', { name: '' }).textContent).toContain(
			'Stamp awarded successfully.'
		);
	});

	it('shows the failure feedback returned by the award action', () => {
		render(AwardStampPage, {
			props: {
				data: {
					missions: MISSIONS,
					awardTokenPrefill: '',
					communityName: 'Mah Meri'
				},
				form: { ok: false, message: 'This QR code is not valid. Please check and try again.' }
			}
		});

		expect(screen.getByText('This QR code is not valid. Please check and try again.')).toBeTruthy();
	});
});
