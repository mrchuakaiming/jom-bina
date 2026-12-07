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
