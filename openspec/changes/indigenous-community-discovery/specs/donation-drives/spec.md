# Spec Delta

## Purpose

Lets community and NGO partners publish donation drives and activities so the public can learn about them and record interest or participation.

## ADDED Requirements

### Requirement: Activity listing

The system SHALL display published donation drives and NGO activities with a title, organizer, community, date or location, and summary.

#### Scenario: Open the activities page

- **GIVEN** at least one published activity
- **WHEN** a user opens the donation drives page
- **THEN** the system lists activities with the required fields

#### Scenario: No published activities

- **GIVEN** no activities are published
- **WHEN** the page is opened
- **THEN** the system shows an empty state instead of a blank page

### Requirement: Activity detail

The system SHALL show each activity's goal, how contributions or participation help, and instructions for joining.

#### Scenario: View an activity

- **GIVEN** a published activity
- **WHEN** the user opens its detail view
- **THEN** the system displays the goal, impact explanation, and joining instructions

#### Scenario: Activity with no location

- **GIVEN** an online activity without a physical location
- **WHEN** its detail view is opened
- **THEN** the system shows it as online without a location error

### Requirement: Join action

The system SHALL record a signed-in visitor's interest or participation for an activity and reflect that state in the UI.

#### Scenario: Join an activity

- **GIVEN** a signed-in visitor viewing an activity
- **WHEN** they activate the join control
- **THEN** the system stores the join and displays the activity as joined

#### Scenario: Join again

- **GIVEN** a visitor who already joined an activity
- **WHEN** they activate the join control again
- **THEN** the system keeps a single join record and does not create a duplicate

#### Scenario: Join without sign-in

- **GIVEN** an unsigned-in visitor
- **WHEN** they activate the join control
- **THEN** the system prompts sign-in and does not record a join

### Requirement: Steward activity contributions

The system SHALL allow community stewards to create and edit activities for their own community.

#### Scenario: Steward creates an activity

- **GIVEN** a steward linked to Community A
- **WHEN** they save a new activity for Community A
- **THEN** the activity becomes visible on the donation drives page

#### Scenario: Steward creates activity for another community

- **GIVEN** a steward linked to Community A
- **WHEN** they try to save an activity for Community B
- **THEN** the system rejects the activity
