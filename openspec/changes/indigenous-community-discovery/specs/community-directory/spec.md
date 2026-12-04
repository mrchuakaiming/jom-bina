# Spec Delta

## Purpose

Lets the general public discover Malaysia indigenous communities through a searchable, filterable directory and detailed profiles describing culture, location, and how to connect.

## ADDED Requirements

### Requirement: Community listing

The system SHALL present available communities with their name, state or region, short description, and image.

#### Scenario: Directory opens

- **GIVEN** at least one published community
- **WHEN** a user opens the directory
- **THEN** the system lists the available communities with the required summary fields

#### Scenario: Empty directory

- **GIVEN** no communities match the current view
- **WHEN** the directory is opened
- **THEN** the system shows an empty state instead of a broken or blank list

### Requirement: Community search

The system SHALL filter the directory by text matching community name, state, language, or cultural keywords.

#### Scenario: Search by region

- **GIVEN** communities in Sabah and Sarawak
- **WHEN** the user searches for "Sabah"
- **THEN** the system shows only communities matching that text

#### Scenario: Clear search

- **GIVEN** an active text search
- **WHEN** the user clears the search field
- **THEN** the system restores the full directory view

### Requirement: Region filtering

The system SHALL allow filtering communities by state or region and SHALL combine that filter with text search.

#### Scenario: Combined filters

- **GIVEN** a text search and a selected state
- **WHEN** both filters are applied
- **THEN** the system shows only communities satisfying both conditions

#### Scenario: No matching communities

- **GIVEN** filters that match no community
- **WHEN** the results are computed
- **THEN** the system shows an empty state with a way to reset filters

### Requirement: Community profile detail

The system SHALL show a detail page with the community's full description, language, location, cultural notes, and contact or visit guidance.

#### Scenario: Open a profile

- **GIVEN** a community in the directory
- **WHEN** the user selects it
- **THEN** the system opens a detail page containing the required profile fields

#### Scenario: Optional content missing

- **GIVEN** a community with no festivals, products, or activities yet
- **WHEN** its detail page is opened
- **THEN** the system omits those optional sections without showing an error

### Requirement: Steward-maintained profile content

The system SHALL display the most recently saved steward-provided profile content when it exists.

#### Scenario: Steward updates a profile

- **GIVEN** a steward has saved a new description for their community
- **WHEN** any user opens that community's profile
- **THEN** the system displays the saved description

#### Scenario: No steward update yet

- **GIVEN** a community with no steward-provided description
- **WHEN** its profile is opened
- **THEN** the system displays the seeded profile description
