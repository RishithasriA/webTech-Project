# Submission Notes

## Project title
Campus Lost and Found Portal

## Problem statement
Students may lose personal belongings around campus, while people who find items may not know how to return them. This portal provides a shared digital place to publish lost/found reports and submit ownership claims.

## Objectives
- Provide a central platform for lost and found item reports.
- Allow users to search listings efficiently.
- Protect user accounts through password hashing and token-based authentication.
- Provide a claim workflow for returning items to their owners.
- Allow an administrator to review claims and update item status.

## Modules
1. Authentication and user management
2. Lost/found item reporting
3. Search and listing
4. Claim submission
5. Administrator claim review
6. Image upload

## Database collections
- `users`: name, email, hashed password, role, timestamps
- `items`: title, category, description, location, date, listing type, image path, status, poster reference
- `claims`: item reference, claimant reference, message, review status and reviewer

## Testing evidence to capture
Capture your own screenshots after running the application:
1. Successful registration response in Postman
2. Successful login response and token (hide the token in the final report)
3. Item report creation response
4. Item list and search result
5. Claim submission response
6. Claim approval/rejection response using an admin account
7. MongoDB collections in Compass
8. Browser home page and responsive view

## Declaration
This package is a project source-code submission template. Add your institution's required cover page, student details, screenshots and declaration before final submission.
