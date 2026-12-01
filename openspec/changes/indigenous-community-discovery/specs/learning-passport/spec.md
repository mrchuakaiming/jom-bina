# Spec Delta

## Purpose

Turns exploration into a guided learning experience where public visitors complete missions, earn digital stamps, and see their collected progress in a personal passport view.

## ADDED Requirements

### Requirement: Mission catalog

The system SHALL present available missions with their completion criteria and the stamp awarded.

#### Scenario: Open the passport

- **GIVEN** one or more configured missions
- **WHEN** a visitor opens the learning passport
- **THEN** the system lists the missions with criteria and their stamps

#### Scenario: Mission already earned

- **GIVEN** a visitor has already earned a mission's stamp
- **WHEN** the catalog is displayed
- **THEN** the system marks that mission as completed

### Requirement: Stamp awarding

The system SHALL award a stamp when a signed-in visitor completes the mission's defined action.

#### Scenario: Complete a mission

- **GIVEN** a signed-in visitor and a mission requiring a defined exploration action
- **WHEN** the visitor completes that action
- **THEN** the system adds the mission's stamp to the visitor's passport

#### Scenario: Action not completed

- **GIVEN** a signed-in visitor who has not completed a mission's action
- **WHEN** the passport is viewed
- **THEN** the system does not award that mission's stamp

#### Scenario: Visitor not signed in

- **GIVEN** an unsigned-in visitor
- **WHEN** they complete an action that would earn a stamp
- **THEN** the system prompts sign-in and does not award the stamp

### Requirement: One stamp per mission

The system SHALL award each mission's stamp at most once per visitor.

#### Scenario: Repeat the completion action

- **GIVEN** a visitor who already earned a mission's stamp
- **WHEN** they perform the completion action again
- **THEN** the system keeps a single stamp and does not create a duplicate

### Requirement: Passport progress view

The system SHALL show each signed-in visitor's collected and uncollected stamps with the date each stamp was earned.

#### Scenario: New visitor passport

- **GIVEN** a signed-in visitor with no earned stamps
- **WHEN** they open their passport
- **THEN** the system shows uncollected stamps and a zero progress count

#### Scenario: Returning visitor passport

- **GIVEN** a visitor who has earned at least one stamp
- **WHEN** they open their passport
- **THEN** the system shows each earned stamp with its earn date and the current progress count
