# Spec Delta

## Purpose

Turns exploration into a guided learning experience where users follow verified missions, collect digital stamps through steward verification, and see their progress in a personal passport.

## ADDED Requirements

### Requirement: Published mission catalog

The system SHALL present only admin-verified missions in the learning passport, including each mission's completion criteria, linked community, and stamp.

#### Scenario: User opens the passport

- **GIVEN** one or more published missions and a signed-in `user`
- **WHEN** the user opens their learning passport
- **THEN** the system lists the published missions with their criteria and stamps

#### Scenario: Pending or rejected mission is hidden

- **GIVEN** a mission that is pending verification or was rejected by an admin
- **WHEN** a user opens the learning passport
- **THEN** the system does not show that mission in the catalog

#### Scenario: Mission already earned

- **GIVEN** a user has already earned a mission's stamp
- **WHEN** the catalog is displayed
- **THEN** the system marks that mission as completed

### Requirement: Steward mission creation

The system SHALL allow a steward to create a mission for their linked community; a newly created mission SHALL remain pending until an admin verifies it.

#### Scenario: Steward creates a mission

- **GIVEN** a `steward` linked to Community A
- **WHEN** they submit a new mission for Community A
- **THEN** the system stores the mission as pending and does not publish it

#### Scenario: Steward creates a mission for another community

- **GIVEN** a `steward` linked to Community A
- **WHEN** they attempt to create a mission for Community B
- **THEN** the system rejects the attempt and creates no mission

#### Scenario: Non-steward creates a mission

- **GIVEN** a signed-in account without the `steward` role
- **WHEN** it attempts to create a mission
- **THEN** the system rejects the attempt

### Requirement: Admin mission verification

The system SHALL allow an admin to approve or reject a submitted mission; only approved missions SHALL appear in the passport catalog.

#### Scenario: Admin approves a mission

- **GIVEN** a pending mission
- **WHEN** an `admin` approves it
- **THEN** the system publishes the mission and makes it available in the passport catalog

#### Scenario: Admin rejects a mission

- **GIVEN** a pending mission
- **WHEN** an `admin` rejects it
- **THEN** the system keeps the mission out of the passport catalog

#### Scenario: Non-admin verifies a mission

- **GIVEN** a signed-in account without the `admin` role
- **WHEN** it attempts to approve or reject a mission
- **THEN** the system rejects the attempt and records no verification decision

### Requirement: Personal passport QR

The system SHALL show each signed-in user a personal QR code in their passport for steward mission verification.

#### Scenario: User opens their passport QR

- **GIVEN** a signed-in `user`
- **WHEN** they open their learning passport
- **THEN** the system displays their personal QR code

#### Scenario: Unsigned-in person requests a passport QR

- **GIVEN** an unsigned-in person
- **WHEN** they attempt to open a learning passport or QR code
- **THEN** the system prompts them to sign in and shows no QR code

### Requirement: Stamp awarding by steward scan

The system SHALL award a mission stamp only when a steward scans a user's personal QR code and confirms completion of a published mission.

#### Scenario: Steward verifies a completed mission

- **GIVEN** a `steward` and a signed-in user who completed a published mission
- **WHEN** the steward scans the user's QR code and confirms that mission
- **THEN** the system adds the mission's stamp to the user's passport with the earn date

#### Scenario: Steward scans for an unpublished mission

- **GIVEN** a mission that is pending or rejected
- **WHEN** a steward attempts to award its stamp
- **THEN** the system rejects the award

#### Scenario: Non-steward attempts to award a stamp

- **GIVEN** a signed-in account without the `steward` role
- **WHEN** it attempts to award a mission stamp by scanning a QR code
- **THEN** the system rejects the attempt and awards no stamp

#### Scenario: Invalid QR code

- **GIVEN** a QR code that does not belong to a user account
- **WHEN** a steward scans it
- **THEN** the system rejects the scan and awards no stamp

### Requirement: One stamp per mission per user

The system SHALL award each mission's stamp at most once per user.

#### Scenario: Repeat the verification scan

- **GIVEN** a user who already earned a mission's stamp
- **WHEN** a steward scans their QR code and confirms the same mission again
- **THEN** the system keeps a single stamp and does not create a duplicate

### Requirement: Passport progress view

The system SHALL show each signed-in user's collected and uncollected stamps with the date each stamp was earned.

#### Scenario: New user passport

- **GIVEN** a signed-in user with no earned stamps
- **WHEN** they open their passport
- **THEN** the system shows uncollected stamps and a zero progress count

#### Scenario: Returning user passport

- **GIVEN** a user who has earned at least one stamp
- **WHEN** they open their passport
- **THEN** the system shows each earned stamp with its earn date and the current progress count
