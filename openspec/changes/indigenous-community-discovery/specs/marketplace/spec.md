# Spec Delta

## Purpose

Provides a public, mock-only storefront where visitors discover products offered by participating communities. Community stewards manage products for their own community. The marketplace is for demonstration and does not support real purchases.

For this marketplace, all products successfully saved by a community steward are considered available and publicly visible.

## ADDED Requirements

### Requirement: Public product listing

The system SHALL read available products from the Supabase database and display them to signed-in and unsigned-in users. Each listing SHALL show the product name, price label, category, and originating community. Product images are optional; the listing SHALL handle a missing image without an image error. The marketplace SHALL clearly indicate that it is a demo.

#### Scenario: Open marketplace with available products

- **GIVEN** one or more available products exist in the Supabase database
- **WHEN** a signed-in or unsigned-in user opens the marketplace
- **THEN** the system displays each available product with its name, price label, category, and originating community
- **AND** the system identifies the marketplace as a demo

#### Scenario: Product listing has no image

- **GIVEN** an available product has no image
- **WHEN** the product appears in the marketplace listing
- **THEN** the system displays the product information without an image error

#### Scenario: Marketplace has no matching products

- **GIVEN** no available products match the current filters
- **WHEN** a user opens the marketplace or applies filters
- **THEN** the system displays an empty state instead of a blank product list

### Requirement: Product filtering

The system SHALL allow users to filter available products by category and originating community. When both filters are selected, the system SHALL show only products matching both selections. The system SHALL provide a way to clear the selected filters.

#### Scenario: Filter by category

- **GIVEN** available products in multiple categories
- **WHEN** a user selects one category
- **THEN** the system displays only products in that category

#### Scenario: Filter by community

- **GIVEN** available products from multiple communities
- **WHEN** a user selects one community
- **THEN** the system displays only products from that community

#### Scenario: Apply category and community filters together

- **GIVEN** products across multiple categories and communities
- **WHEN** a user selects a category and a community
- **THEN** the system displays only products matching both selected values

#### Scenario: Clear filters

- **GIVEN** one or more product filters are active
- **WHEN** a user clears the filters
- **THEN** the system displays all available products

### Requirement: Product detail

The system SHALL show a detail view for an available product with its name, price label, category, originating community, description, and community story. A product image is optional; the detail view SHALL handle a missing image without an image error. The detail view SHALL clearly indicate that the marketplace is a demo.

#### Scenario: View an available product

- **GIVEN** an available product exists in the Supabase database
- **WHEN** a user opens that product's detail route
- **THEN** the system displays the product's name, price label, category, originating community, description, and community story
- **AND** the system identifies the marketplace as a demo

#### Scenario: Product detail has no image

- **GIVEN** an available product has no image
- **WHEN** a user opens its detail route
- **THEN** the system displays the product information without an image error

#### Scenario: Product does not exist

- **GIVEN** no product exists for the requested product detail route
- **WHEN** a user opens that route
- **THEN** the system displays a not-found state
- **AND** the not-found state provides a way to return to the marketplace

### Requirement: Demonstration-only purchase control

The system SHALL provide a purchase-related control for demonstration. Activating the control SHALL display a demo-only notice and SHALL NOT initiate checkout, place an order, or collect payment details. The marketplace SHALL NOT provide a payment form.

#### Scenario: Activate the purchase control

- **GIVEN** a user is viewing an available product
- **WHEN** the user activates the purchase-related control
- **THEN** the system displays a notice that purchasing is for demonstration only
- **AND** the system does not initiate checkout or place an order

#### Scenario: No payment collection

- **GIVEN** a user views or interacts with the marketplace
- **WHEN** the user reaches the end of the purchase demonstration
- **THEN** the system has not requested or collected payment details

### Requirement: Steward product management

The system SHALL allow a community steward to add, edit, and delete products belonging to the community linked to that steward's account. A product SHALL have a name, price label, category, community, description, and community story; its image is optional. A product saved by its steward SHALL become publicly available immediately. The system SHALL reject management actions for products belonging to another community and SHALL leave those products unchanged.

#### Scenario: Steward adds a product to their community

- **GIVEN** a steward is linked to Community A
- **WHEN** the steward saves a product for Community A with all required fields
- **THEN** the system stores the product for Community A
- **AND** the product becomes available in the public marketplace immediately

#### Scenario: Steward saves a product without an image

- **GIVEN** a steward is linked to Community A
- **WHEN** the steward saves a product for Community A with all required fields except an image
- **THEN** the system stores the product without an image
- **AND** the product becomes available in the public marketplace immediately

#### Scenario: Steward omits a required product field

- **GIVEN** a steward is adding or editing a product
- **WHEN** the steward submits the product without a name, price label, category, community, description, or community story
- **THEN** the system does not save the product with the missing required field

#### Scenario: Steward edits their community's product

- **GIVEN** a steward is linked to Community A and a product belongs to Community A
- **WHEN** the steward saves an edit to that product
- **THEN** the system stores the edit
- **AND** the updated product is available in the public marketplace immediately

#### Scenario: Steward deletes their community's product

- **GIVEN** a steward is linked to Community A and a product belongs to Community A
- **WHEN** the steward deletes that product
- **THEN** the deleted product SHALL no longer appear in the public marketplace or be accessible through its product detail route

#### Scenario: Steward attempts to manage another community's product

- **GIVEN** a steward is linked to Community A and a product belongs to Community B
- **WHEN** the steward attempts to edit or delete that product
- **THEN** the system rejects the action
- **AND** the product belonging to Community B remains unchanged and available

#### Scenario: Steward directly opens another community's product management page

- **GIVEN** a steward is linked to Community A and a product belongs to Community B
- **WHEN** the steward directly requests the management page for that product by URL, bypassing the normal marketplace UI
- **THEN** the system rejects the request
- **AND** the system does not expose an editable management page for that product
- **AND** the product belonging to Community B remains unchanged

#### Scenario: Visitor attempts product management

- **GIVEN** a user has the visitor role
- **WHEN** the user attempts to add, edit, or delete a product
- **THEN** the system rejects the action
- **AND** no product is added, changed, or deleted
