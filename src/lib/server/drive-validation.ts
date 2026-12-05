/**
 * Shared server-side validation for donation drive submissions.
 */
import type { UserRole } from '#lib/domain/permissions.js';

/** A validated donation drive form payload ready for a database write. */
export type DonationDriveInput = {
	communityId: string;
	title: string;
	summary: string;
	goal: string;
	impactExplanation: string;
	joiningInstructions: string;
	eventDate: string | null;
	location: string | null;
};

/** Field-level validation errors keyed by form field name. */
export type DonationDriveErrors = Partial<Record<DriveFormField, string>>;

/** Form fields accepted on the donation drive create/edit form. */
export type DriveFormField =
	| 'communityId'
	| 'title'
	| 'summary'
	| 'goal'
	| 'impactExplanation'
	| 'joiningInstructions'
	| 'eventDate'
	| 'location';

const MAX_FIELD_LENGTH = 2000;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function readString(formData: FormData, field: DriveFormField): string {
	const value = formData.get(field);

	return typeof value === 'string' ? value.trim() : '';
}

/**
 * Validates a donation drive submission from form data.
 *
 * A drive must have a community, title, summary, goal, impact explanation, and
 * joining instructions, plus either an event date or a location (physical or
 * online drives are supported through the location field).
 *
 * @param formData - Raw submitted form data.
 * @returns The validated payload, or field errors when validation fails.
 */
export function validateDonationDriveForm(formData: FormData): {
	input: DonationDriveInput | null;
	errors: DonationDriveErrors;
} {
	const communityId = readString(formData, 'communityId');
	const title = readString(formData, 'title');
	const summary = readString(formData, 'summary');
	const goal = readString(formData, 'goal');
	const impactExplanation = readString(formData, 'impactExplanation');
	const joiningInstructions = readString(formData, 'joiningInstructions');
	const eventDate = readString(formData, 'eventDate');
	const location = readString(formData, 'location');

	const errors: DonationDriveErrors = {};

	if (!UUID_PATTERN.test(communityId)) {
		errors.communityId = 'Choose a community for this donation drive.';
	}

	for (const [field, value] of [
		['title', title],
		['summary', summary],
		['goal', goal],
		['impactExplanation', impactExplanation],
		['joiningInstructions', joiningInstructions]
	] as const) {
		if (value.length === 0) {
			errors[field] = 'This field is required.';
		} else if (value.length > MAX_FIELD_LENGTH) {
			errors[field] = 'This field is too long.';
		}
	}

	if (eventDate.length > 0 && !ISO_DATE_PATTERN.test(eventDate)) {
		errors.eventDate = 'Use the YYYY-MM-DD date format.';
	}

	// A drive needs a date, a physical location, or an explicit online note.
	if (eventDate.length === 0 && location.length === 0) {
		errors.location = 'Provide a location, an event date, or an online participation note.';
	}

	if (location.length > MAX_FIELD_LENGTH) {
		errors.location = 'This field is too long.';
	}

	const hasErrors = Object.keys(errors).length > 0;

	return {
		input: hasErrors
			? null
			: {
					communityId,
					title,
					summary,
					goal,
					impactExplanation,
					joiningInstructions,
					eventDate: eventDate.length > 0 ? eventDate : null,
					location: location.length > 0 ? location : null
				},
		errors
	};
}

/**
 * Returns whether the profile may manage donation drives for an organisation.
 *
 * Kept separate from the UI predicates so route actions and RLS share one rule.
 *
 * @param profile - The trusted profile from the protected-action gate.
 * @returns True only for NGO profiles.
 */
export function isDonationDriveManager(profile: {
	role: UserRole;
	organisationId: string | null;
}): boolean {
	return profile.role === 'ngo' && profile.organisationId !== null;
}
