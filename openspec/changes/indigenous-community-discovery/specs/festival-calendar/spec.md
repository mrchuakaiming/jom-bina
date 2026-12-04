# Spec Delta

## Purpose

Shows seasonal celebrations and holidays of participating communities, including dates and cultural context, so visitors can learn when and how communities celebrate.

## ADDED Requirements

### Requirement: Calendar and list view

The system SHALL display festival entries in both calendar and chronological list views ordered by date.

#### Scenario: Open the calendar

- **GIVEN** one or more festival entries
- **WHEN** a user opens the festival calendar
- **THEN** the system shows the entries in calendar and list views ordered by date

#### Scenario: Same-date festivals

- **GIVEN** multiple festivals on the same date
- **WHEN** that date is viewed
- **THEN** the system shows every festival entry for that date

### Requirement: Festival detail information

The system SHALL show each festival's name, community, date or season, description, and an explanation of how it is celebrated.

#### Scenario: View a festival

- **GIVEN** a published festival entry
- **WHEN** the user opens its detail view
- **THEN** the system displays the required information

#### Scenario: Missing optional image

- **GIVEN** a festival with no image
- **WHEN** its detail view is opened
- **THEN** the system displays the text information without an image placeholder error

### Requirement: Festival filtering

The system SHALL allow filtering festivals by community and by month.

#### Scenario: Filter by community and month

- **GIVEN** festivals from several communities and months
- **WHEN** the user selects one community and one month
- **THEN** the system shows only festivals matching both filters

#### Scenario: No matching festivals

- **GIVEN** a filter combination with no festival entries
- **WHEN** results are computed
- **THEN** the system shows an empty state and allows filters to be cleared

### Requirement: Approximate date handling

The system SHALL label celebrations without a fixed Gregorian date as seasonal or approximate instead of assigning an exact date.

#### Scenario: Seasonal celebration

- **GIVEN** a festival recorded as occurring in a season rather than on a fixed date
- **WHEN** it is displayed
- **THEN** the system marks it as seasonal or approximate

#### Scenario: Fixed-date celebration

- **GIVEN** a festival with an exact date
- **WHEN** it is displayed
- **THEN** the system shows that exact date without an approximate label

### Requirement: Steward festival contributions

The system SHALL allow community stewards to add and edit festival entries for their own community.

#### Scenario: Steward adds a festival

- **GIVEN** a steward linked to Community A
- **WHEN** they save a new festival for Community A
- **THEN** the festival becomes visible in the calendar for Community A

#### Scenario: Steward edits another community's festival

- **GIVEN** a steward linked to Community A
- **WHEN** they try to edit a festival belonging to Community B
- **THEN** the system rejects the edit
