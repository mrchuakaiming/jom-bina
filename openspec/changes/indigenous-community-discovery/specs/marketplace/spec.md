# Spec Delta

## Purpose

Provides a mock storefront where visitors discover community-made products such as traditional clothing, accessories, souvenirs, and preserved food without real transactions.

## ADDED Requirements

### Requirement: Product listing

The system SHALL display available mock products with a name, image, price label, category, and originating community.

#### Scenario: Open the marketplace

- **GIVEN** at least one product listing
- **WHEN** a user opens the marketplace
- **THEN** the system lists products with the required fields

#### Scenario: Empty marketplace

- **GIVEN** no products match the current view
- **WHEN** the marketplace is opened
- **THEN** the system shows an empty state instead of a blank page

### Requirement: Product filtering

The system SHALL allow filtering products by category and by originating community.

#### Scenario: Filter by category

- **GIVEN** products in several categories
- **WHEN** the user selects one category
- **THEN** the system shows only products in that category

#### Scenario: Combined filter

- **GIVEN** a selected category and a selected community
- **WHEN** both filters are applied
- **THEN** the system shows only products satisfying both conditions

### Requirement: Product detail

The system SHALL show a product detail view with its description, community story, and a clear indication that the marketplace is a demo.

#### Scenario: View a product

- **GIVEN** a published product listing
- **WHEN** the user opens its detail view
- **THEN** the system shows the description, community story, and demo indication

#### Scenario: Product with no image

- **GIVEN** a product without an image
- **WHEN** its detail view is opened
- **THEN** the system shows the product information without an image error

### Requirement: No real transactions

The system SHALL NOT collect payment details or place real orders; purchase-related controls SHALL be labelled as demo-only or disabled.

#### Scenario: Activate a purchase control

- **GIVEN** a product detail view
- **WHEN** the user activates a purchase-related control
- **THEN** the system shows a demo-only notice and does not start a checkout

#### Scenario: Payment details requested

- **GIVEN** the marketplace UI
- **WHEN** a user looks for a payment form
- **THEN** the system provides no payment form and collects no payment details

### Requirement: Steward product contributions

The system SHALL allow community stewards to add and edit product listings for their own community.

#### Scenario: Steward adds a product

- **GIVEN** a steward linked to Community A
- **WHEN** they save a new product for Community A
- **THEN** the product becomes visible in the marketplace attributed to Community A

#### Scenario: Steward edits another community's product

- **GIVEN** a steward linked to Community A
- **WHEN** they try to edit a product belonging to Community B
- **THEN** the system rejects the edit
