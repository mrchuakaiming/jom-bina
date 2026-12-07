# Spec Delta

## Purpose

Defines how individual users, community stewards, NGO organisation accounts, and platform administrators sign in, receive roles, and are limited to the content and actions allowed by their verified scope.

## ADDED Requirements

### Requirement: Four user groups

The system SHALL support exactly four roles: `user`, `steward`, `ngo`, and `admin`. Every account SHALL have exactly one role.

#### Scenario: New individual account

- **GIVEN** an individual who signs in for the first time
- **WHEN** the account is created
- **THEN** the system assigns the `user` role with no community or organisation scope

#### Scenario: Verified steward account

- **GIVEN** an account approved as a steward
- **WHEN** the account profile is loaded
- **THEN** the system identifies it as `steward` and exposes exactly one linked community

#### Scenario: Verified NGO account

- **GIVEN** an organisation account approved as an NGO
- **WHEN** the account profile is loaded
- **THEN** the system identifies it as `ngo` and exposes the linked organisation

#### Scenario: Admin account

- **GIVEN** a platform administrator account
- **WHEN** the account profile is loaded
- **THEN** the system identifies it as `admin` with platform-wide verification access

### Requirement: Steward applications

The system SHALL allow a signed-in `user` to apply to become a steward for one community by submitting a statement of connection, and SHALL keep the application pending until an `admin` approves or rejects it. The application page SHALL be available to `user` accounts only; steward, NGO, and admin accounts do not apply. When rejecting an application, the admin SHALL provide a reason so the applicant understands what to improve.

#### Scenario: User applies to become a steward

- **GIVEN** a signed-in `user`
- **WHEN** they submit a steward application selecting one community and writing a statement of their connection to that community
- **THEN** the system records the application as pending with the chosen community and statement, and keeps the account's role as `user`

#### Scenario: User submits an application without a statement

- **GIVEN** a signed-in `user`
- **WHEN** they submit a steward application without a statement of connection
- **THEN** the system rejects the submission and records no application

#### Scenario: User applies while already a steward

- **GIVEN** a signed-in `steward`, `ngo`, or `admin` account
- **WHEN** they attempt to open or submit the steward application page
- **THEN** the system refuses the attempt and records no application

#### Scenario: User with a pending application sees its status

- **GIVEN** a signed-in `user` with a pending steward application
- **WHEN** they open the application page
- **THEN** the system shows the application as waiting for review with the submitted community and statement

#### Scenario: Admin approves a steward application

- **GIVEN** a pending steward application
- **WHEN** an `admin` approves it
- **THEN** the system changes the account to `steward` and links it to the applied-for community

#### Scenario: Admin rejects a steward application with a reason

- **GIVEN** a pending steward application
- **WHEN** an `admin` rejects it and provides a reason
- **THEN** the system keeps the account as `user` with no community scope and stores the reason on the application

#### Scenario: Admin rejects a steward application without a reason

- **GIVEN** a pending steward application
- **WHEN** an `admin` attempts to reject it without a reason
- **THEN** the system rejects the attempt and records no review decision

#### Scenario: Non-admin reviews a steward application

- **GIVEN** a signed-in account without the `admin` role
- **WHEN** it attempts to approve or reject a steward application
- **THEN** the system rejects the attempt and leaves the application unchanged

### Requirement: NGO applications

The system SHALL allow an organisation to submit an NGO application and SHALL create an active `ngo` account only after an `admin` approves it.

#### Scenario: Organisation submits an NGO application

- **GIVEN** an organisation representative
- **WHEN** they submit an NGO application
- **THEN** the system records the application as pending without granting the `ngo` role

#### Scenario: Admin approves an NGO application

- **GIVEN** a pending NGO application
- **WHEN** an `admin` approves it
- **THEN** the system creates an `ngo` account linked to the approved organisation

#### Scenario: Admin rejects an NGO application

- **GIVEN** a pending NGO application
- **WHEN** an `admin` rejects it
- **THEN** the system does not create an active `ngo` account for that organisation

#### Scenario: Non-admin reviews an NGO application

- **GIVEN** a signed-in account without the `admin` role
- **WHEN** it attempts to approve or reject an NGO application
- **THEN** the system rejects the attempt and leaves the application unchanged

### Requirement: Admin verification authority

The system SHALL allow only `admin` accounts to verify steward applications, NGO applications, donation drives, and missions.

#### Scenario: Admin verifies submitted content

- **GIVEN** a pending application, donation drive, or mission
- **WHEN** an `admin` approves or rejects it
- **THEN** the system records the decision and updates the item's published state

#### Scenario: Non-admin attempts verification

- **GIVEN** a signed-in account without the `admin` role
- **WHEN** it attempts to verify an application, donation drive, or mission
- **THEN** the system rejects the attempt and records no verification decision

### Requirement: Email and password registration and sign-in

The system SHALL allow people to register and sign in with an email address and password for all four user groups.

#### Scenario: Successful registration

- **GIVEN** a person who wants to use the website
- **WHEN** they register with their name, email address, and password
- **THEN** the system creates their sign-in account in Supabase Auth and lets them continue into the website

#### Scenario: Successful sign-in

- **GIVEN** a person who already has a registered account
- **WHEN** they sign in with their email address and password
- **THEN** the system signs them in with their existing role and scope

#### Scenario: Invalid sign-in details

- **GIVEN** a person enters an email address or password that does not match a registered account
- **WHEN** they try to sign in
- **THEN** the system shows a clear error and does not grant access

### Requirement: Sign-in required to use the website

The system SHALL require visitors to register and sign in before using the website.

#### Scenario: Unauthenticated person opens the website

- **GIVEN** an unsigned-in person
- **WHEN** they try to open any page except the sign-in or registration pages
- **THEN** the system redirects them to the sign-in page and preserves the original destination

#### Scenario: Authenticated person uses the website

- **GIVEN** a signed-in person
- **WHEN** they open a page in the website
- **THEN** the system allows them to continue

### Requirement: Role-scoped writes

The system SHALL scope writes by role: users to their own progress, stewards to their linked community, NGO accounts to their linked organisation, and admins to platform-wide verification.

#### Scenario: User updates their own progress

- **GIVEN** a signed-in `user`
- **WHEN** they participate in a mission or join a donation drive
- **THEN** the system records the progress against their own account

#### Scenario: User attempts to update another account's progress

- **GIVEN** a signed-in `user`
- **WHEN** they attempt to update another user's passport or donation participation
- **THEN** the system rejects the attempt

#### Scenario: Steward manages their own community

- **GIVEN** a `steward` linked to Community A
- **WHEN** they save content or create a mission for Community A
- **THEN** the system accepts and stores the change

#### Scenario: Steward manages another community

- **GIVEN** a `steward` linked to Community A
- **WHEN** they attempt to save content or create a mission for Community B
- **THEN** the system rejects the change and leaves Community B unchanged

#### Scenario: NGO manages its own donation drives

- **GIVEN** an `ngo` account linked to Organisation A
- **WHEN** it creates or edits a donation drive for Organisation A
- **THEN** the system stores the drive as pending verification

#### Scenario: NGO manages another organisation's drives

- **GIVEN** an `ngo` account linked to Organisation A
- **WHEN** it attempts to create or edit a donation drive for Organisation B
- **THEN** the system rejects the attempt and leaves Organisation B unchanged

### Requirement: User progress persistence

The system SHALL persist a user's earned stamps and joined donation drives across sessions.

#### Scenario: Stamps survive a new session

- **GIVEN** a signed-in `user` who has earned a stamp
- **WHEN** they sign out and sign back in
- **THEN** the earned stamp is still shown in their passport

#### Scenario: Joined donation drive survives a new session

- **GIVEN** a signed-in `user` who joined a donation drive
- **WHEN** they return on another device and sign in
- **THEN** the donation drive still shows as joined
