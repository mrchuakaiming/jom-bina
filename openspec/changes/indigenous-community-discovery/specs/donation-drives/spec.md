# Spec Delta

## Purpose

Lets verified NGO organisation accounts publish donation drives and lets signed-in users discover them and record participation.

## ADDED Requirements

### Requirement: Donation drive listing

The system SHALL display published donation drives with their title, organising NGO, community, date or location, and summary.

#### Scenario: Open the donation drives page

- **GIVEN** at least one published donation drive
- **WHEN** a person opens the donation drives page
- **THEN** the system lists the drives with the required fields

#### Scenario: No published donation drives

- **GIVEN** no donation drives are published
- **WHEN** the page is opened
- **THEN** the system shows an empty state instead of a blank page

### Requirement: Donation drive detail

The system SHALL show each donation drive's goal, how participation helps, and instructions for joining.

#### Scenario: View a donation drive

- **GIVEN** a published donation drive
- **WHEN** a person opens its detail view
- **THEN** the system displays the goal, impact explanation, and joining instructions

#### Scenario: Donation drive with no physical location
- **GIVEN** an online donation drive without a physical location
- **WHEN** its detail view is opened
- **THEN** the system shows it as online without a location error

### Requirement: Donation drive submission validation

The system SHALL require a title, organising NGO, community, summary, goal, impact explanation, joining instructions, and either an event date or a location before accepting a donation drive.

#### Scenario: Valid donation drive submission
- **GIVEN** an approved NGO account submits a donation drive with all required fields
- **WHEN** it submits the drive
- **THEN** the system stores the drive as pending verification

#### Scenario: Missing required donation drive field
- **GIVEN** an approved NGO account submits a donation drive with a required field missing
- **WHEN** it submits the drive
- **THEN** the system rejects the submission and identifies the missing field

### Requirement: Join action

The system SHALL record a signed-in user's participation in a donation drive and reflect that state in the UI.

#### Scenario: User joins a donation drive

- **GIVEN** a signed-in `user` viewing a published donation drive
- **WHEN** they activate the join control
- **THEN** the system stores the participation and displays the drive as joined

#### Scenario: User joins again

- **GIVEN** a user who already joined a donation drive
- **WHEN** they activate the join control again
- **THEN** the system keeps a single participation record and does not create a duplicate

#### Scenario: User joins without signing in

- **GIVEN** an unsigned-in person
- **WHEN** they activate the join control
- **THEN** the system prompts sign-in and does not record participation

#### Scenario: User withdraws participation

- **GIVEN** a signed-in user who joined a donation drive
- **WHEN** they activate the withdraw control
- **THEN** the system removes that user's participation record and displays the drive as not joined

#### Scenario: Another user's participation is protected

- **GIVEN** a signed-in user viewing donation drive participation
- **WHEN** they attempt to change another user's participation record
- **THEN** the system rejects the attempt and leaves the other user's record unchanged

### Requirement: NGO donation drive submission

The system SHALL allow an `ngo` account to create and edit donation drives for its linked organisation; submitted drives SHALL remain pending until an admin verifies them.

#### Scenario: NGO creates a donation drive

- **GIVEN** an `ngo` account linked to Organisation A
- **WHEN** it submits a new donation drive for Organisation A
- **THEN** the system stores the drive as pending and does not publish it

#### Scenario: NGO edits its own donation drive

- **GIVEN** an `ngo` account linked to Organisation A
- **WHEN** it edits a donation drive belonging to Organisation A
- **THEN** the system stores the edit as pending verification

#### Scenario: NGO edits another organisation's donation drive

- **GIVEN** an `ngo` account linked to Organisation A
- **WHEN** it attempts to edit a donation drive belonging to Organisation B
- **THEN** the system rejects the attempt and leaves Organisation B's drive unchanged

#### Scenario: Non-NGO submits a donation drive

- **GIVEN** a signed-in account without the `ngo` role
- **WHEN** it attempts to create a donation drive
- **THEN** the system rejects the attempt

### Requirement: Admin donation drive verification

The system SHALL allow only an `admin` to approve or reject a submitted donation drive; only approved drives SHALL appear publicly.

#### Scenario: Admin approves a donation drive

- **GIVEN** a pending donation drive
- **WHEN** an `admin` approves it
- **THEN** the system publishes the drive on the donation drives page

#### Scenario: Admin rejects a donation drive

- **GIVEN** a pending donation drive
- **WHEN** an `admin` rejects it
- **THEN** the system keeps the drive unpublished

#### Scenario: Non-admin verifies a donation drive

- **GIVEN** a signed-in account without the `admin` role
- **WHEN** it attempts to approve or reject a donation drive
- **THEN** the system rejects the attempt and records no verification decision
