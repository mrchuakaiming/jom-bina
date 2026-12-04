# Spec Delta

## Purpose

Provides an authenticated, mock-only storefront where registered users discover products offered by participating communities. Community stewards manage products for their own community, subject to admin approval before a new product is made public. The marketplace does not support real purchases.

## ADDED Requirements

### Requirement: Authenticated marketplace access

The system SHALL allow only signed-in users with registered accounts to access marketplace listings, filters, and product details. The system SHALL enforce this restriction in both route handling and underlying product data access; hiding marketplace links SHALL NOT count as enforcement. An unauthenticated request to any marketplace route SHALL redirect the user to sign-in or present a sign-in prompt. After successful sign-in, the system SHALL send the user to the marketplace root. If sign-in fails or is cancelled, the system SHALL NOT display marketplace product data.

#### Scenario: Signed-in user opens marketplace

- **GIVEN** a registered user is signed in
- **WHEN** the user opens the marketplace
- **THEN** the system displays products available to authenticated users

#### Scenario: Unauthenticated user requests marketplace listing

- **GIVEN** a person is not signed in
- **WHEN** they request the marketplace listing route directly
- **THEN** the system redirects them to sign-in or presents a sign-in prompt
- **AND** the system does not display product listings

#### Scenario: Unauthenticated user requests product detail

- **GIVEN** a person is not signed in
- **WHEN** they request an individual product detail route directly
- **THEN** the system redirects them to sign-in or presents a sign-in prompt
- **AND** the system does not display product details

#### Scenario: Successful sign-in after marketplace access is blocked

- **GIVEN** an unauthenticated person attempted to access any marketplace route
- **WHEN** they successfully sign in with a registered account
- **THEN** the system opens the marketplace root

#### Scenario: Sign-in does not succeed

- **GIVEN** an unauthenticated person is prompted to sign in for marketplace access
- **WHEN** sign-in fails or is cancelled
- **THEN** the system does not display marketplace product data

#### Scenario: Unauthenticated request bypasses the interface

- **GIVEN** a person is not signed in
- **WHEN** they request marketplace product data without using the website interface
- **THEN** the data access layer denies the request
- **AND** no product listing or detail data is returned

## MODIFIED Requirements

### Requirement: Product listing

The system SHALL read available products from the Supabase database for signed-in, registered users. Each listing SHALL show the product name, price label, category, and originating community. Product images are optional; the listing SHALL handle a missing image without an image error.

The marketplace SHALL clearly indicate that it is a demo.

Products awaiting initial admin approval SHALL NOT appear in listings.

#### Scenario: Open marketplace with available products

- **GIVEN** one or more admin-approved products exist in the Supabase database
- **AND** a registered user is signed in
- **WHEN** the user opens the marketplace
- **THEN** the system displays each available product with its name, price label, category, and originating community
- **AND** the system identifies the marketplace as a demo

#### Scenario: Product listing has no image

- **GIVEN** an available product has no image
- **AND** a registered user is signed in
- **WHEN** the product appears in the marketplace listing
- **THEN** the system displays the product information without an image error

#### Scenario: Marketplace has no matching products

- **GIVEN** no available products match the current filters
- **AND** a registered user is signed in
- **WHEN** the user opens the marketplace or applies filters
- **THEN** the system displays an empty state instead of a blank product list

#### Scenario: Product awaiting initial approval

- **GIVEN** a steward has submitted a new product that has not been approved by an admin
- **WHEN** a signed-in user opens the marketplace or requests that product's detail route
- **THEN** the product is not listed or exposed as a public product

### Requirement: Product filtering

The system SHALL allow signed-in, registered users to filter available products by category and originating community. When both filters are selected, the system SHALL show only products matching both selections. The system SHALL provide a way to clear the selected filters.

#### Scenario: Filter by category

- **GIVEN** available products in multiple categories
- **AND** a registered user is signed in
- **WHEN** the user selects one category
- **THEN** the system displays only products in that category

#### Scenario: Filter by community

- **GIVEN** available products from multiple communities
- **AND** a registered user is signed in
- **WHEN** the user selects one community
- **THEN** the system displays only products from that community

#### Scenario: Apply category and community filters together

- **GIVEN** products across multiple categories and communities
- **AND** a registered user is signed in
- **WHEN** the user selects a category and a community
- **THEN** the system displays only products matching both selected values

#### Scenario: Clear filters

- **GIVEN** one or more product filters are active
- **AND** a registered user is signed in
- **WHEN** the user clears the filters
- **THEN** the system displays all available products

### Requirement: Product detail

The system SHALL show a detail view for an available product to signed-in, registered users with its name, price label, category, originating community, description, and community story. A product image is optional; the detail view SHALL handle a missing image without an image error. The detail view SHALL clearly indicate that the marketplace is a demo. The system SHALL not expose a product awaiting initial approval through its detail route.

#### Scenario: View an available product

- **GIVEN** an admin-approved product exists in the Supabase database
- **AND** a registered user is signed in
- **WHEN** the user opens that product's detail route
- **THEN** the system displays the product's name, price label, category, originating community, description, and community story
- **AND** the system identifies the marketplace as a demo

#### Scenario: Product detail has no image

- **GIVEN** an available product has no image
- **AND** a registered user is signed in
- **WHEN** the user opens its detail route
- **THEN** the system displays the product information without an image error

#### Scenario: Product does not exist or is not publicly available

- **GIVEN** no publicly available product exists for the requested product detail route
- **AND** a registered user is signed in
- **WHEN** the user opens that route
- **THEN** the system displays a not-found state
- **AND** the not-found state provides a way to return to the marketplace

### Requirement: Demonstration-only purchase control

The system SHALL provide a purchase-related control for demonstration to signed-in, registered users. Activating the control SHALL display a demo-only notice and SHALL NOT initiate checkout, place an order, or collect payment details. The marketplace SHALL NOT provide a payment form.

#### Scenario: Activate the purchase control

- **GIVEN** a signed-in, registered user is viewing an available product
- **WHEN** the user activates the purchase-related control
- **THEN** the system displays a notice that purchasing is for demonstration only
- **AND** the system does not initiate checkout or place an order

#### Scenario: No payment collection

- **GIVEN** a signed-in, registered user views or interacts with the marketplace
- **WHEN** the user reaches the end of the purchase demonstration
- **THEN** the system has not requested or collected payment details

### Requirement: Steward product management and admin approval

The system SHALL allow a steward to add, edit, and delete products belonging to the community linked to that steward's account. A product SHALL have a name, price label, category, community, description, and community story; its image is optional. A new product SHALL remain unavailable to users until an admin approves it. A steward's edit to an approved product SHALL remain visible with its previously approved values while the edit is pending admin review. When an admin approves the edit, the system SHALL make the updated values available. The system SHALL reject management actions for products belonging to another community and SHALL leave those products unchanged. Only an admin SHALL approve a steward's product submission or edit.

#### Scenario: Steward submits a new product

- **GIVEN** a steward is linked to Community A
- **WHEN** the steward saves a product for Community A with all required fields
- **THEN** the system stores the product as awaiting admin approval
- **AND** the product is not available in the marketplace

#### Scenario: Admin approves a new product

- **GIVEN** a product submitted by a steward is awaiting admin approval
- **WHEN** an admin approves the product
- **THEN** the product becomes available in the marketplace to signed-in users

#### Scenario: Steward saves a product without an image

- **GIVEN** a steward is linked to Community A
- **WHEN** the steward saves a product for Community A with all required fields except an image
- **THEN** the system stores the product without an image as awaiting admin approval
- **AND** the product is not available in the marketplace until approved

#### Scenario: Steward omits a required product field

- **GIVEN** a steward is adding or editing a product
- **WHEN** the steward submits the product without a name, price label, category, community, description, or community story
- **THEN** the system does not save the product with the missing required field

#### Scenario: Steward edits their community's approved product

- **GIVEN** a steward is linked to Community A and an approved product belongs to Community A
- **WHEN** the steward saves an edit to that product
- **THEN** the previously approved product values remain available in the marketplace
- **AND** the edited values await admin approval

#### Scenario: Admin approves an edit

- **GIVEN** a steward's edit to an approved product is awaiting admin review
- **WHEN** an admin approves the edit
- **THEN** the updated product values become available in the marketplace

#### Scenario: Steward deletes their community's product

- **GIVEN** a steward is linked to Community A and a product belongs to Community A
- **WHEN** the steward deletes that product
- **THEN** the product is no longer available in the marketplace or through its product detail route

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

- **GIVEN** a signed-in user has the visitor role
- **WHEN** the user attempts to add, edit, delete, or approve a product
- **THEN** the system rejects the action
- **AND** no product is added, changed, deleted, or approved

#### Scenario: Steward attempts to approve a product

- **GIVEN** a steward has submitted a product or edit awaiting approval
- **WHEN** the steward attempts to approve or reject that submission
- **THEN** the system rejects the action
- **AND** the submission remains awaiting admin review
