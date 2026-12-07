# Spec Delta

## Purpose

Shows dated and seasonal celebrations of participating communities, including their cultural context. It allows community stewards to maintain festival information and allows ordinary signed-in users to suggest new festivals or corrections without directly changing published content.

## ADDED Requirements

### Requirement: Festival calendar and list views

The system SHALL provide a month-grid calendar and a chronological list view for festival entries. Users SHALL be able to switch between these views without losing the selected month, community filter, or other active filter state.

#### Scenario: Open the festival calendar

- **GIVEN** a signed-in user opens `/calendar`
- **WHEN** the page loads
- **THEN** the system selects the current month and year
- **AND** displays the month-grid calendar by default
- **AND** provides a control to switch to the chronological list view

#### Scenario: Navigate to the previous month

- **GIVEN** the calendar is displaying a selected month and year
- **WHEN** the user selects the previous-month control
- **THEN** the system displays the preceding month
- **AND** updates the selected month and year used by both views

#### Scenario: Navigate to the next month

- **GIVEN** the calendar is displaying a selected month and year
- **WHEN** the user selects the next-month control
- **THEN** the system displays the following month
- **AND** updates the selected month and year used by both views

#### Scenario: Navigate across a year boundary

- **GIVEN** the calendar is displaying December of a year
- **WHEN** the user selects the next month
- **THEN** the calendar displays January of the following year
- **AND** the selected year is updated correctly

#### Scenario: Switch views without losing filters

- **GIVEN** a user has selected a month and a community filter
- **WHEN** the user switches between calendar and list views
- **THEN** both views use the same selected month, year, and community filter
- **AND** switching views does not reset the active filters

#### Scenario: Same-date festivals

- **GIVEN** multiple exact-date festivals share the same date
- **WHEN** that date is displayed in either view
- **THEN** every festival is shown
- **AND** no festival is overwritten or omitted because another festival has the same date

#### Scenario: Chronological list ordering

- **GIVEN** exact-date festivals exist in the selected month
- **WHEN** the user switches to list view
- **THEN** festivals are ordered by event date ascending
- **AND** festivals sharing a date are ordered by name ascending

#### Scenario: No dated festivals in the selected month

- **GIVEN** no exact-date festivals match the selected month and community filter
- **WHEN** the calendar or list view is displayed
- **THEN** the system shows a clear empty state for the dated results
- **AND** the user can change or clear the community filter

### Requirement: Exact-date and seasonal festival presentation

The system SHALL distinguish festivals with an exact Gregorian date from festivals recorded with a seasonal or approximate description. The system SHALL NOT assign an invented exact date to a seasonal festival.

A festival record SHALL contain exactly one of `event_date` or `season`, consistent with the existing database constraint.

#### Scenario: Display a fixed-date festival

- **GIVEN** a festival has an `event_date`
- **WHEN** it is displayed in the calendar, list, or detail page
- **THEN** the system displays the stored date as an exact date
- **AND** does not apply a seasonal or approximate label

#### Scenario: Display a seasonal festival separately

- **GIVEN** a festival has a `season` value and no `event_date`
- **WHEN** the calendar or list view is displayed
- **THEN** the system displays the festival in a separate section labelled `Seasonal festivals`
- **AND** does not place it on a specific day in the month grid
- **AND** displays the stored seasonal description as supplied

#### Scenario: Apply month and community filters to dated festivals

- **GIVEN** festivals exist for multiple communities and dates
- **WHEN** the user selects a community and navigates to a month and year
- **THEN** the dated results include only festivals whose `community_id` matches the selected community and whose `event_date` falls within the selected month and year
- **AND** the community and month/year criteria are combined using AND logic

#### Scenario: Keep seasonal festivals separate from month-matched results

- **GIVEN** the user has selected a month and year
- **WHEN** the calendar or list view is displayed
- **THEN** seasonal festivals are not treated as matches for that month
- **AND** any seasonal entries shown are kept in the separate `Seasonal festivals` section
- **AND** the separate `Seasonal festivals` section remains visible outside the selected-month results
- **AND** seasonal entries in that section are filtered by community, not by month/year
- **AND** the interface explains that seasonal entries do not have a fixed month and are not part of the selected month's dated results

#### Scenario: Clear the community filter

- **GIVEN** a community filter is active
- **WHEN** the user clears that filter
- **THEN** dated results include all communities for the selected month and year
- **AND** the seasonal section includes seasonal entries from all communities

#### Scenario: Handle approximate dates without conversion

- **GIVEN** a festival is recorded with a seasonal description, including a lunar or culturally determined period
- **WHEN** the system displays or filters the festival
- **THEN** it uses the stored descriptive text
- **AND** does not calculate a Gregorian date, convert a lunar date, or infer a month

#### Scenario: No automatic annual recurrence

- **GIVEN** a festival has an exact `event_date`
- **WHEN** the system displays the festival in another year
- **THEN** it does not automatically create or move an occurrence to that year
- **AND** the stored date remains the date of that specific occurrence until a steward updates it

### Requirement: Festival detail information

The system SHALL provide a dedicated festival detail page at `/calendar/[id]`. The detail page SHALL show the festival's name, community, exact date or seasonal description, description, and explanation of how it is celebrated.

#### Scenario: Open a festival detail page

- **GIVEN** a festival exists
- **WHEN** the user opens `/calendar/[id]` for that festival
- **THEN** the system displays the festival's name, community, date or season, description, and `how_it_is_celebrated` content

#### Scenario: Festival detail for a seasonal entry

- **GIVEN** a festival has a seasonal description and no exact date
- **WHEN** its detail page is opened
- **THEN** the system displays the seasonal description
- **AND** does not display a fabricated exact date

#### Scenario: Festival ID does not exist

- **GIVEN** the requested festival ID does not identify an existing festival
- **WHEN** the user opens `/calendar/[id]`
- **THEN** the system returns a not-found response and displays a clear not-found state
- **AND** does not display another festival's information

#### Scenario: Missing optional image

- **GIVEN** a festival has no `image_path` or its optional image cannot be displayed
- **WHEN** its detail page is opened
- **THEN** the system displays the festival's text information without a broken image or image-loading error

### Requirement: Optional festival images

Festival images SHALL be optional for both seeded festivals and festivals created by stewards. A missing image SHALL NOT prevent a festival from being created, displayed, or edited.

Stewards SHALL be able to upload, replace, or remove an image for a festival belonging to their linked community. Ordinary-user festival suggestions SHALL NOT upload or directly change festival images in this MVP; a steward may add or change an image during direct management or after reviewing a suggestion.

#### Scenario: Steward creates a festival without an image

- **GIVEN** a steward is creating a festival for their linked community
- **WHEN** they save the festival without selecting an image
- **THEN** the system accepts the festival if all required text and date/season fields are valid
- **AND** the festival is visible without an image

#### Scenario: Steward uploads or replaces a festival image

- **GIVEN** a steward manages a festival belonging to their linked community
- **WHEN** they upload or replace its image
- **THEN** the system stores the image in the existing `public-images` bucket using a community-scoped storage path
- **AND** the festival references the stored image path

#### Scenario: Steward removes a festival image

- **GIVEN** a festival has an image
- **WHEN** its linked community steward removes the image
- **THEN** the festival remains valid and visible without an image

#### Scenario: Reject an unsupported festival image

- **GIVEN** a steward selects an image that is not JPEG, PNG, or WebP, or is larger than 5 MiB
- **WHEN** they attempt to upload it
- **THEN** the system rejects the upload and explains the supported image requirements

### Requirement: Steward festival management

The system SHALL allow a `steward` to create, edit, and delete festival entries belonging only to the steward's linked community. A steward's community scope SHALL be taken from the authenticated profile and SHALL NOT be trusted from a client-supplied community ID.

Direct festival changes made by an authorized steward SHALL become visible to calendar users immediately after a successful save or delete. Festival management SHALL NOT require a separate admin approval workflow in this MVP.

Deleting a festival SHALL also remove its pending edit suggestions, because a suggestion targeting a deleted festival can no longer be applied. The deletion SHALL NOT be recoverable in this MVP.

#### Scenario: Steward creates a festival for their community

- **GIVEN** a steward is linked to Community A
- **WHEN** they create a valid festival for Community A
- **THEN** the system saves the festival with Community A's ID
- **AND** it becomes visible in the calendar immediately after the save succeeds

#### Scenario: Steward edits a festival for their community

- **GIVEN** a steward is linked to Community A
- **AND** a festival belongs to Community A
- **WHEN** they save valid changes to that festival
- **THEN** the system updates the festival
- **AND** the updated information is visible immediately

#### Scenario: Steward attempts to create a festival for another community

- **GIVEN** a steward is linked to Community A
- **WHEN** they submit a festival with a client-supplied Community B ID
- **THEN** the system ignores or rejects the supplied scope
- **AND** does not create a festival for Community B

#### Scenario: Steward deletes a festival for their community

- **GIVEN** a steward is linked to Community A
- **AND** a festival belongs to Community A
- **WHEN** they confirm deletion of that festival
- **THEN** the system removes the festival from the calendar immediately
- **AND** removes pending edit suggestions targeting that festival
- **AND** shows a confirmation that the festival was deleted

#### Scenario: Steward attempts to delete another community's festival

- **GIVEN** a steward is linked to Community A
- **AND** a festival belongs to Community B
- **WHEN** they attempt to delete the festival
- **THEN** the system rejects the deletion
- **AND** leaves the festival unchanged

#### Scenario: Non-steward attempts to delete a festival

- **GIVEN** a signed-in account has the `user`, `ngo`, or `admin` role and is not acting as the linked community steward
- **WHEN** it attempts to delete a festival
- **THEN** the system rejects the operation
- **AND** no festival record is removed

#### Scenario: Steward attempts to edit another community's festival

- **GIVEN** a steward is linked to Community A
- **AND** a festival belongs to Community B
- **WHEN** they attempt to edit the festival
- **THEN** the system rejects the edit
- **AND** leaves the festival unchanged

#### Scenario: Non-steward attempts direct festival management

- **GIVEN** a signed-in account has the `user`, `ngo`, or `admin` role and is not acting as the linked community steward
- **WHEN** it attempts to create, edit, or delete a festival directly
- **THEN** the system rejects the operation
- **AND** no festival record is created, changed, or removed

#### Scenario: Validate the festival date fields

- **GIVEN** a steward submits a festival form
- **WHEN** both `event_date` and `season` are empty or both are populated
- **THEN** the system rejects the submission with a field-level validation error
- **AND** no festival record is created or updated

### Requirement: Ordinary-user festival suggestions

The system SHALL allow a signed-in account with the `user` role to suggest a new festival for a community and to suggest edits to an existing festival. Suggestions SHALL be stored as pending submissions and SHALL NOT directly create or modify published festival records.

A suggestion for a new festival SHALL include the proposed community, name, description, celebration explanation, and exactly one of an exact date or seasonal description. An edit suggestion SHALL identify an existing festival and include at least one proposed change to its name, exact date or season, description, or celebration explanation. A suggestion MAY include an optional explanatory note or source/context for the steward. Users SHALL NOT change a festival's community assignment or image through a suggestion. Each submission SHALL record its submitter, community, suggestion type, proposed values, pending/review status, and (after review) reviewer and review timestamp.

#### Scenario: Offer suggestion actions to an ordinary user

- **GIVEN** a signed-in account has the `user` role
- **WHEN** it opens the calendar or a festival detail page
- **THEN** the system provides an action to suggest a new festival from the calendar
- **AND** provides an action to suggest an edit from the festival detail page
- **AND** does not expose direct festival-management controls to that account

#### Scenario: User suggests a new festival

- **GIVEN** a signed-in account has the `user` role
- **WHEN** they submit a valid new-festival suggestion for a community
- **THEN** the system stores the suggestion with `pending` status
- **AND** the existing public festival list remains unchanged until a community steward approves it
- **AND** the system confirms that the suggestion was submitted for review

#### Scenario: User suggests an edit to an existing festival

- **GIVEN** a signed-in account has the `user` role
- **AND** an existing festival is displayed
- **WHEN** they submit a valid edit suggestion for one or more supported festival fields
- **THEN** the system stores the proposed changes with `pending` status
- **AND** the existing festival remains unchanged until a community steward approves the suggestion
- **AND** the system confirms that the suggestion was submitted for review

#### Scenario: User submits an invalid suggestion

- **GIVEN** a signed-in account with the `user` role submits a suggestion
- **WHEN** required fields are missing, no editable field is changed for an edit suggestion, or both/neither date and season are supplied for a new-festival suggestion
- **THEN** the system rejects the suggestion with validation errors
- **AND** no pending suggestion is stored

#### Scenario: Non-user role attempts to submit an ordinary-user suggestion

- **GIVEN** an account does not have the `user` role
- **WHEN** it attempts to use the ordinary-user suggestion action
- **THEN** the system rejects the submission
- **AND** no suggestion is stored

#### Scenario: User attempts to modify a published festival directly

- **GIVEN** a signed-in account has the `user` role
- **WHEN** it attempts to update a row in the published `festivals` table directly
- **THEN** the database rejects the update under RLS
- **AND** the published festival remains unchanged

### Requirement: Festival suggestion review

The system SHALL allow only a steward linked to the suggestion's community to review that community's pending festival suggestions. A steward SHALL be able to approve or reject a suggestion. The review decision and any resulting festival creation or update SHALL be applied atomically.

#### Scenario: Steward reviews a new-festival suggestion

- **GIVEN** a pending new-festival suggestion belongs to Community A
- **AND** the reviewer is a steward linked to Community A
- **WHEN** the steward approves the suggestion
- **THEN** the system creates a festival using the approved proposed fields
- **AND** marks the suggestion as approved with reviewer and review timestamp recorded
- **AND** the new festival becomes visible in the calendar

#### Scenario: Steward reviews an edit suggestion

- **GIVEN** a pending edit suggestion targets a festival belonging to Community A
- **AND** the reviewer is a steward linked to Community A
- **WHEN** the steward approves the suggestion
- **THEN** the system applies the proposed field changes to the target festival
- **AND** marks the suggestion as approved with reviewer and review timestamp recorded
- **AND** the updated festival information becomes visible

#### Scenario: Steward rejects a suggestion

- **GIVEN** a pending festival suggestion belongs to Community A
- **AND** the reviewer is a steward linked to Community A
- **WHEN** the steward rejects the suggestion
- **THEN** the system marks the suggestion as rejected with reviewer and review timestamp recorded
- **AND** does not create a festival or change the existing festival

#### Scenario: Steward attempts to review another community's suggestion

- **GIVEN** a steward is linked to Community A
- **AND** a pending suggestion belongs to Community B
- **WHEN** the steward attempts to view or review that suggestion
- **THEN** the system rejects or withholds the operation
- **AND** the suggestion remains unchanged

#### Scenario: Non-steward attempts to review a suggestion

- **GIVEN** an account is not the steward linked to the suggestion's community
- **WHEN** it attempts to approve or reject the suggestion
- **THEN** the system rejects the operation
- **AND** the suggestion and published festival data remain unchanged

#### Scenario: Prevent duplicate review of a completed suggestion

- **GIVEN** a suggestion already has `approved` or `rejected` status
- **WHEN** a steward attempts to review it again
- **THEN** the system rejects the second review
- **AND** does not apply the proposed changes a second time

#### Scenario: Keep pending suggestions private

- **GIVEN** a festival suggestion has `pending` status
- **WHEN** an unrelated user or a steward from another community requests it
- **THEN** the system does not expose the pending suggestion
- **AND** only its submitter and stewards linked to its community may read it

### Requirement: Festival data and access security

The system SHALL enforce festival and suggestion authorization on the server and at the Supabase database boundary. UI visibility alone SHALL NOT be treated as authorization.

#### Scenario: Enforce community-scoped festival writes

- **GIVEN** an authenticated steward attempts to create or update a festival
- **WHEN** the database evaluates the write
- **THEN** RLS allows it only when the steward's profile is linked to the festival's `community_id`

#### Scenario: Enforce suggestion ownership and review scope

- **GIVEN** an authenticated user or steward attempts to access or change a festival suggestion
- **WHEN** the database evaluates the operation
- **THEN** RLS permits submitters to create and read only their own suggestions
- **AND** permits review access only to stewards linked to the suggestion's community
- **AND** prevents submitters from changing review status or reviewer metadata

