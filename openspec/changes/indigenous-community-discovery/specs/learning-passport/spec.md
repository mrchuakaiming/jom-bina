# Spec Delta

## Purpose

Turns exploration into a guided learning experience where users follow verified missions, collect digital stamps through steward verification, and see their progress in a personal passport.

## ADDED Requirements

### Requirement: Published mission catalog

The system SHALL present only admin-verified missions on a dedicated missions page, reachable from a `Missions` navigation link beside the `Passport` link. Each mission shows its title, mission type, linked community, completion criteria, stamp label, and progress status. The missions page SHALL offer mission type and community filters so users can narrow the listing.

#### Scenario: User filters missions by mission type and community

- **GIVEN** approved missions from several communities with several mission types
- **WHEN** the user selects a mission type or community filter
- **THEN** the system shows only the missions matching both selections, and clearing the filters shows every mission again

#### Scenario: User opens the missions page

- **GIVEN** one or more admin-approved missions and a signed-in `user` or `steward` account
- **WHEN** they open the missions page
- **THEN** the system lists the approved missions with their title, mission type, community, completion criteria, stamp label, and progress status

#### Scenario: Pending or rejected mission is hidden

- **GIVEN** a mission that is pending verification or was rejected by an admin
- **WHEN** a user opens the learning passport
- **THEN** the system does not show that mission in the catalog

#### Scenario: Mission already earned

- **GIVEN** a person has already earned a mission's stamp
- **WHEN** the missions page is displayed
- **THEN** the system marks that mission as completed

### Requirement: Self-reported mission progress

The system SHALL let a signed-in `user` or `steward` mark an approved mission as in progress and back to not started. Earned stamps always show as completed regardless of the self-reported status.

#### Scenario: User marks a mission in progress

- **GIVEN** a signed-in `user` or `steward` viewing an approved mission they have not earned
- **WHEN** they choose to mark the mission as in progress
- **THEN** the system stores the mission as in progress for that account and shows it as In Progress

#### Scenario: User marks a mission not started

- **GIVEN** a signed-in `user` or `steward` with a mission marked in progress
- **WHEN** they choose to mark the mission as not started
- **THEN** the system removes the in progress record and shows the mission as Not Started

#### Scenario: Earned mission shows completed

- **GIVEN** a person has already earned a mission's stamp
- **WHEN** the missions page is displayed
- **THEN** the system shows the mission as Completed and offers no progress action for it

#### Scenario: Non-owner cannot change another account's progress

- **GIVEN** a signed-in account
- **WHEN** it attempts to change the mission progress of a different account
- **THEN** the system rejects the attempt because progress records are owned by the account that created them

### Requirement: Steward mission creation

The system SHALL allow a steward to create a mission for their linked community. A new mission SHALL be stored as pending until an admin verifies it.

#### Scenario: Steward creates a mission

- **GIVEN** a `steward` linked to Community A
- **WHEN** they submit a new mission for Community A with a title, mission type, description, completion criteria, and stamp label
- **THEN** the system stores the mission as pending for Community A and does not publish it

#### Scenario: Steward creates a mission with an unknown type

- **GIVEN** a `steward` linked to Community A
- **WHEN** they attempt to create a mission with a mission type that is not in the supported set
- **THEN** the system rejects the attempt and creates no mission

#### Scenario: Steward creates a mission for another community

- **GIVEN** a `steward` linked to Community A
- **WHEN** they attempt to create a mission for Community B
- **THEN** the system rejects the attempt and creates no mission

#### Scenario: Non-steward creates a mission

- **GIVEN** a signed-in account without the `steward` role
- **WHEN** it attempts to create a mission
- **THEN** the system rejects the attempt

### Requirement: Admin mission verification

The system SHALL allow an admin to approve or reject a submitted mission; only approved missions SHALL appear in the passport catalog. When rejecting a mission, the admin SHALL provide a reason so the steward can understand what to fix.

#### Scenario: Admin approves a mission

- **GIVEN** a pending mission
- **WHEN** an `admin` approves it
- **THEN** the system publishes the mission and makes it available in the passport catalog

#### Scenario: Admin rejects a mission with a reason

- **GIVEN** a pending mission
- **WHEN** an `admin` rejects it and provides a reason
- **THEN** the system keeps the mission out of the passport catalog and stores the reason

#### Scenario: Admin rejects a mission without a reason

- **GIVEN** a pending mission
- **WHEN** an `admin` attempts to reject it without a reason
- **THEN** the system rejects the attempt and records no verification decision

#### Scenario: Non-admin verifies a mission

- **GIVEN** a signed-in account without the `admin` role
- **WHEN** it attempts to approve or reject a mission
- **THEN** the system rejects the attempt and records no verification decision

### Requirement: Admin mission editing and deletion

The system SHALL allow an `admin` to edit the content of any mission and to delete any mission, regardless of which community the mission belongs to. An admin edit SHALL apply immediately and keep the mission's current verification status. Deleting a mission SHALL remove it from the passport catalog and the steward's submitted list, together with its progress records, earned stamps, and any pending suggestion on it.

#### Scenario: Admin edits any mission

- **GIVEN** a mission in any verification status belonging to any community
- **WHEN** an `admin` edits its title, mission type, description, completion criteria, or stamp label
- **THEN** the system saves the changes immediately and keeps the mission's current verification status

#### Scenario: Admin edit discards a pending suggestion

- **GIVEN** a mission with a pending steward edit or delete suggestion
- **WHEN** an `admin` edits the mission directly
- **THEN** the system applies the admin's changes, keeps the mission's current status, and discards the pending suggestion without applying it

#### Scenario: Admin deletes a mission

- **GIVEN** a mission in any verification status belonging to any community
- **WHEN** an `admin` deletes it
- **THEN** the system removes the mission so it no longer appears in the passport catalog or the steward's submitted list

#### Scenario: Admin deletes a mission with progress and stamps

- **GIVEN** a mission with self-reported progress records and earned stamps
- **WHEN** an `admin` deletes it
- **THEN** the system removes the mission together with those progress records and stamps, and passport progress counts update to exclude the deleted mission

#### Scenario: Steward attempts to delete a mission

- **GIVEN** a mission belonging to Community A
- **WHEN** the steward linked to Community A attempts to delete it directly
- **THEN** the system rejects the attempt and the mission remains unchanged

#### Scenario: Non-admin deletes a mission

- **GIVEN** a signed-in account without the `admin` role
- **WHEN** it attempts to delete a mission
- **THEN** the system rejects the attempt and the mission remains unchanged

### Requirement: Steward mission review feedback

The system SHALL show a steward the review status and admin comment for missions they submitted for their linked community.

#### Scenario: Steward views a rejected mission

- **GIVEN** a steward who submitted a mission that an admin rejected with a reason
- **WHEN** the steward opens the submitted missions page
- **THEN** the system shows the mission as rejected and displays the admin's reason

#### Scenario: Steward views a pending or approved mission

- **GIVEN** a steward who submitted a mission
- **WHEN** the steward opens the submitted missions page
- **THEN** the system shows whether the mission is waiting for review or approved

### Requirement: Steward mission edit and delete suggestions

The system SHALL allow a `steward` to suggest an edit or the deletion of any mission that belongs to their linked community, regardless of which steward submitted it. A suggestion SHALL be stored as pending and SHALL NOT change the mission's published content, community, or verification status; it SHALL take effect only after an admin approves it.

#### Scenario: Steward suggests an edit to a mission in their community

- **GIVEN** a mission belonging to Community A, whether or not the steward submitted it
- **WHEN** the steward linked to Community A suggests edited title, mission type, description, completion criteria, or stamp label
- **THEN** the system stores the suggestion as pending and the mission's published content and verification status stay unchanged

#### Scenario: Steward suggests deleting a mission in their community

- **GIVEN** a mission belonging to Community A, whether or not the steward submitted it
- **WHEN** the steward linked to Community A suggests deleting it
- **THEN** the system stores the deletion suggestion as pending and the mission remains in the passport catalog unchanged

#### Scenario: Steward views their suggestion status

- **GIVEN** a steward who suggested an edit or deletion that an admin has since decided on
- **WHEN** the steward opens the submitted missions page
- **THEN** the system shows the suggestion as pending, approved, or rejected, and the admin's reason when it was rejected

#### Scenario: Second suggestion while one is pending

- **GIVEN** a mission with a pending steward suggestion
- **WHEN** the steward attempts to submit another suggestion for the same mission
- **THEN** the system rejects the attempt and keeps only the existing pending suggestion

#### Scenario: Steward suggests for a mission of another community

- **GIVEN** a mission belonging to Community B
- **WHEN** the steward linked to Community A attempts to suggest an edit or deletion
- **THEN** the system rejects the attempt and records no suggestion

#### Scenario: Suggestion reassigns the mission to another community

- **GIVEN** a mission belonging to Community A
- **WHEN** the steward linked to Community A submits a suggestion that changes the mission's community to Community B
- **THEN** the system rejects the suggestion and the mission keeps Community A

#### Scenario: Suggestion with an unknown mission type

- **GIVEN** a mission belonging to the steward's linked community
- **WHEN** the steward submits an edit suggestion with a mission type outside the supported set
- **THEN** the system rejects the attempt and records no suggestion

#### Scenario: Non-steward account submits a suggestion

- **GIVEN** a signed-in `user` or `ngo` account
- **WHEN** it attempts to suggest an edit or deletion of a mission
- **THEN** the system rejects the attempt and records no suggestion

### Requirement: Admin review of mission suggestions

The system SHALL allow an `admin` to approve or reject a pending mission suggestion. Approving an edit suggestion SHALL apply the suggested content to the mission and mark the mission as approved, because the admin has verified the edited content. Approving a deletion suggestion SHALL delete the mission together with its progress records and earned stamps. Rejecting a suggestion SHALL keep the mission unchanged and SHALL require a reason.

#### Scenario: Admin approves an edit suggestion

- **GIVEN** a pending edit suggestion for an approved mission
- **WHEN** an `admin` approves the suggestion
- **THEN** the system applies the suggested content and the mission stays in the passport catalog as approved

#### Scenario: Admin approves an edit suggestion for a rejected mission

- **GIVEN** a pending edit suggestion for a mission an admin previously rejected
- **WHEN** an `admin` approves the suggestion
- **THEN** the system applies the suggested content, marks the mission as approved, and it appears in the passport catalog

#### Scenario: Admin approves a deletion suggestion

- **GIVEN** a pending deletion suggestion for a mission with self-reported progress records and earned stamps
- **WHEN** an `admin` approves the suggestion
- **THEN** the system deletes the mission with its progress records and stamps, and passport progress counts update to exclude the deleted mission

#### Scenario: Admin rejects a suggestion with a reason

- **GIVEN** a pending mission suggestion
- **WHEN** an `admin` rejects it and provides a reason
- **THEN** the system keeps the mission unchanged, stores the rejection, and shows the reason to the suggesting steward

#### Scenario: Admin rejects a suggestion without a reason

- **GIVEN** a pending mission suggestion
- **WHEN** an `admin` attempts to reject it without a reason
- **THEN** the system rejects the attempt and records no decision

#### Scenario: Non-admin reviews a suggestion

- **GIVEN** a signed-in account without the `admin` role
- **WHEN** it attempts to approve or reject a mission suggestion
- **THEN** the system rejects the attempt and records no decision

### Requirement: Personal passport QR

The system SHALL show each signed-in `user` or `steward` account a personal passport QR code that represents their account's passport token. NGO and admin accounts SHALL never receive a personal learning passport.

#### Scenario: User opens their passport QR

- **GIVEN** a signed-in `user` or `steward`
- **WHEN** they open their learning passport
- **THEN** the system displays their personal QR code and the passport token it represents

#### Scenario: NGO account opens passport

- **GIVEN** a signed-in `ngo` account
- **WHEN** they attempt to open a learning passport
- **THEN** the system shows a clear message that NGO organisation accounts do not have a personal learning passport

#### Scenario: Admin account opens passport

- **GIVEN** a signed-in `admin` account
- **WHEN** they attempt to open a learning passport
- **THEN** the system shows a clear message that admin accounts do not have a personal learning passport

#### Scenario: Unsigned-in person requests a passport QR

- **GIVEN** an unsigned-in person
- **WHEN** they attempt to open a learning passport or QR code
- **THEN** the system prompts them to sign in and shows no QR code

### Requirement: Stamp awarding by steward scan

The system SHALL award a mission stamp only when a signed-in steward verifies a user's passport QR token and confirms completion of an admin-approved mission. The steward flow SHALL let the steward scan a QR code with a camera or enter the passport token manually, then select an approved mission from the steward's own linked community only.

#### Scenario: Signed-in steward scans a user QR

- **GIVEN** a signed-in `steward` linked to Community A and a user's passport QR code
- **WHEN** the steward scans the QR code or enters its token
- **THEN** the system shows the award form with only Community A's approved missions available to award

#### Scenario: Steward verifies a completed mission

- **GIVEN** a `steward` and a signed-in user account that completed an admin-approved mission
- **WHEN** the steward scans or enters the user's passport token and confirms that mission
- **THEN** the system adds that mission's stamp to the user's passport with the earn date and the awarding steward

#### Scenario: Unsigned-in person scans a user QR

- **GIVEN** an unsigned-in person who scans a user's passport QR code
- **WHEN** the scanned page opens
- **THEN** the system prompts the person to sign in as a steward and awards no stamp

#### Scenario: Steward scans for an unpublished mission

- **GIVEN** a mission that is pending or rejected
- **WHEN** a steward attempts to award its stamp
- **THEN** the system rejects the award and records no stamp

#### Scenario: Steward awards another community's mission

- **GIVEN** a `steward` linked to Community A and a mission belonging to Community B
- **WHEN** the steward attempts to award that mission's stamp
- **THEN** the system rejects the award and records no stamp

#### Scenario: Non-steward attempts to award a stamp

- **GIVEN** a signed-in account without the `steward` role
- **WHEN** it attempts to award a mission stamp
- **THEN** the system rejects the attempt and awards no stamp

#### Scenario: Invalid QR code

- **GIVEN** a QR code or passport token that does not belong to a user account
- **WHEN** a steward submits it for verification
- **THEN** the system shows a clear error and awards no stamp

### Requirement: One stamp per mission per user

The system SHALL award each mission's stamp at most once per user.

#### Scenario: Repeat the verification scan

- **GIVEN** a user who already earned a mission's stamp
- **WHEN** a steward scans their QR code and confirms the same mission again
- **THEN** the system keeps a single stamp and does not create a duplicate

### Requirement: Passport progress view

The system SHALL show each signed-in `user` or `steward` account their collected and uncollected mission stamps, with the earn date for each collected stamp.

#### Scenario: New user passport

- **GIVEN** a signed-in `user` or `steward` with no earned stamps
- **WHEN** they open their passport
- **THEN** the system shows uncollected stamps and a progress count of zero

#### Scenario: Returning user passport

- **GIVEN** a signed-in `user` or `steward` who has earned at least one stamp
- **WHEN** they open their passport
- **THEN** the system shows each earned stamp with its earn date and the current progress count out of the total approved missions
