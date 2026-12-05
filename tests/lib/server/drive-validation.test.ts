/**
 * Tests for donation drive submission validation.
 */
import { describe, expect, it } from 'vitest';

import {
	isDonationDriveManager,
	validateDonationDriveForm
} from '../../../src/lib/server/drive-validation';

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

const COMMUNITY_ID = '10000000-0000-4000-8000-000000000001';

function createValidFormData(): FormData {
	const formData = new FormData();

	formData.set('communityId', COMMUNITY_ID);
	formData.set('title', 'Craft documentation fund');
	formData.set('summary', 'A community-led documentation drive.');
	formData.set('goal', 'Provide approved documentation materials.');
	formData.set('impactExplanation', 'Supports community-controlled records.');
	formData.set('joiningInstructions', 'Contact the organiser before attending.');
	formData.set('eventDate', '2027-04-17');
	formData.set('location', 'Sungai Bumbun, Pulau Carey');

	return formData;
}

/* -------------------------------------------------------------------------- */
/* Tests                                                                      */
/* -------------------------------------------------------------------------- */

describe('validateDonationDriveForm', () => {
	it('accepts a complete physical donation drive submission', () => {
		const { input, errors } = validateDonationDriveForm(createValidFormData());

		expect(errors).toEqual({});
		expect(input).toMatchObject({
			communityId: COMMUNITY_ID,
			title: 'Craft documentation fund',
			eventDate: '2027-04-17',
			location: 'Sungai Bumbun, Pulau Carey'
		});
	});

	it('accepts an online drive with a location note instead of a date', () => {
		const formData = createValidFormData();
		formData.set('eventDate', '');
		formData.set('location', 'Online — join via the shared link');

		const { input, errors } = validateDonationDriveForm(formData);

		expect(errors).toEqual({});
		expect(input?.eventDate).toBeNull();
		expect(input?.location).toBe('Online — join via the shared link');
	});

	it('accepts a drive with only a date and no location', () => {
		const formData = createValidFormData();
		formData.set('location', '');

		const { errors } = validateDonationDriveForm(formData);

		expect(errors).toEqual({});
	});

	it('rejects a submission missing every required field', () => {
		const { input, errors } = validateDonationDriveForm(new FormData());

		expect(input).toBeNull();
		expect(errors.communityId).toBeDefined();
		expect(errors.title).toBeDefined();
		expect(errors.summary).toBeDefined();
		expect(errors.goal).toBeDefined();
		expect(errors.impactExplanation).toBeDefined();
		expect(errors.joiningInstructions).toBeDefined();
		expect(errors.location).toBeDefined();
	});

	it('identifies the specific missing field', () => {
		const formData = createValidFormData();
		formData.set('goal', '');

		const { input, errors } = validateDonationDriveForm(formData);

		expect(input).toBeNull();
		expect(errors.goal).toBe('This field is required.');
		expect(errors.title).toBeUndefined();
	});

	it('rejects a malformed event date', () => {
		const formData = createValidFormData();
		formData.set('eventDate', '17 April 2027');

		const { input, errors } = validateDonationDriveForm(formData);

		expect(input).toBeNull();
		expect(errors.eventDate).toBe('Use the YYYY-MM-DD date format.');
	});

	it('rejects a drive with neither a date nor a location', () => {
		const formData = createValidFormData();
		formData.set('eventDate', '');
		formData.set('location', '');

		const { input, errors } = validateDonationDriveForm(formData);

		expect(input).toBeNull();
		expect(errors.location).toBeDefined();
	});

	it('rejects a malformed community identifier', () => {
		const formData = createValidFormData();
		formData.set('communityId', 'not-a-uuid');

		const { input, errors } = validateDonationDriveForm(formData);

		expect(input).toBeNull();
		expect(errors.communityId).toBeDefined();
	});
});

describe('isDonationDriveManager', () => {
	it('allows an NGO profile with an organisation scope', () => {
		expect(
			isDonationDriveManager({ role: 'ngo', organisationId: 'org-a' })
		).toBe(true);
	});

	it('rejects an NGO profile without an organisation scope', () => {
		expect(isDonationDriveManager({ role: 'ngo', organisationId: null })).toBe(false);
	});

	it('rejects user, steward, and admin profiles', () => {
		expect(isDonationDriveManager({ role: 'user', organisationId: null })).toBe(false);
		expect(isDonationDriveManager({ role: 'steward', organisationId: null })).toBe(false);
		expect(isDonationDriveManager({ role: 'admin', organisationId: null })).toBe(false);
	});
});
