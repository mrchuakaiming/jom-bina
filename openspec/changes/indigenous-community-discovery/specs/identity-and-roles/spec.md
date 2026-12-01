# Spec Delta

## Purpose

Defines how general public visitors and indigenous community stewards sign in, which role they receive, and how that role limits access to community-owned content and personal progress.

## ADDED Requirements

### Requirement: Two user roles

The system SHALL distinguish general public visitors from community stewards and associate each steward with exactly one community.

#### Scenario: New user is a visitor

- **GIVEN** a person who has just signed in for the first time
- **WHEN** the account is created
- **THEN** the system assigns the `visitor` role and no community scope

#### Scenario: Steward is linked to a community

- **GIVEN** an account designated as a community steward
- **WHEN** the account's profile is loaded
- **THEN** the system identifies it as `steward` and exposes the single community it may manage

### Requirement: Email sign-in

The system SHALL support email-based sign-in for both user groups.

#### Scenario: Successful sign-in

- **GIVEN** a person with access to their email inbox
- **WHEN** they request a sign-in link and open it
- **THEN** the system signs them in with their existing role and community scope

#### Scenario: Invalid sign-in link

- **GIVEN** a sign-in link that has expired or was already used
- **WHEN** the person opens it
- **THEN** the system shows a clear error and does not grant access

### Requirement: Public browsing without an account

The system SHALL allow unauthenticated users to view public discovery content.

#### Scenario: Visitor browses public pages

- **GIVEN** an unsigned-in person
- **WHEN** they open the directory, community profiles, festival calendar, marketplace, or donation drives
- **THEN** the system displays the content without requiring sign-in

#### Scenario: Protected action without an account

- **GIVEN** an unsigned-in person
- **WHEN** they try to earn a stamp, join an activity, or edit community content
- **THEN** the system prompts them to sign in and does not record the action

### Requirement: Steward edit scoping

The system SHALL allow community stewards to create and edit content only for the community linked to their account.

#### Scenario: Steward edits own community

- **GIVEN** a steward linked to Community A
- **WHEN** they save a change to Community A's profile, festivals, products, or activities
- **THEN** the system accepts and stores the change

#### Scenario: Steward attempts cross-community edit

- **GIVEN** a steward linked to Community A
- **WHEN** they attempt to save a change to Community B
- **THEN** the system rejects the change and leaves Community B unchanged

### Requirement: Visitor progress persistence

The system SHALL persist a visitor's earned stamps and joined activities across sessions.

#### Scenario: Stamps survive a new session

- **GIVEN** a signed-in visitor who has earned a stamp
- **WHEN** they sign out and sign back in
- **THEN** the earned stamp is still shown in their passport

#### Scenario: Joined activity survives a new session

- **GIVEN** a signed-in visitor who joined an activity
- **WHEN** they return on another device and sign in
- **THEN** the activity still shows as joined
