# StaySaudi Functional Requirements Checklist

Specification: Hotel Owner Registration & Approval Workflow, 07 August 2026

## 1. Hotel Owner Onboarding

- Admin manually creates a hotel: implemented in `AdminAddHotelPage.jsx`.
- Admin assigns an existing hotel owner: implemented.
- Admin creates a new `hotel_owner` account: implemented.
- Password setup/login email flow: implemented through Supabase Auth.
- Owner is linked to one assigned hotel: implemented with profile/hotel ownership and RLS.
- Hotel owner self-registration request: implemented in `OwnerRegistrationPage.jsx`.
- Registration data: hotel name, owner/business name, email, phone, address, city, country, Google Maps link, description, room count, category.
- Optional business license and identity/CNIC uploads: implemented.
- Logo and cover uploads: implemented.

## 2. Approval Workflow

- Draft -> Pending Approval submission: implemented.
- Pending owners cannot use full management pages: enforced by `OwnerApprovedRoute.jsx`.
- Pending hotels are not public/bookable: enforced in frontend and database migration.
- Admin new-request notification: implemented.
- Admin Review / Approve / Reject / Need Info: implemented.
- Rejection reason and requested changes: implemented.
- Rejected/Need Info owner can edit and resubmit: implemented.
- Approved owner receives status email: Edge Function implemented.
- Approved + verified owner dashboard is unlocked: implemented.

## 3. Hotel Owner Dashboard

- Edit hotel profile: implemented.
- Logo / cover / unlimited gallery: implemented.
- Room categories/types: implemented.
- Multiple room photos: implemented.
- Amenities: implemented.
- Room prices: implemented.
- Availability: implemented.
- Booking management: implemented.
- Accept (Confirm) / Reject reservations: implemented.
- Availability calendar: implemented.
- Customer reviews: implemented.
- Owner review responses: implemented.
- Revenue tracking: implemented.
- Booking analytics: implemented.
- Free cleaning request for eligible checked-out + paid bookings: implemented.

## 4. Admin Hotel Management

- Pending / Approved / Rejected / Suspended filters: implemented.
- Complete application view: implemented.
- Approve / Reject: implemented.
- Suspend / Reactivate: implemented.
- Edit hotel: implemented.
- Verify / Remove Verification: implemented.
- Per-hotel booking statistics: implemented.
- Per-hotel cleaning eligibility count: implemented.
- Cleaning team assignment and completion tracking: implemented.
- Manual in-app + email notification to hotel owner: implemented.

## 5. Hotel Status Flow

`Draft -> Pending Approval -> Approved -> Active -> Suspended`

Approved and Active hotels are treated as approved properties. They are public/bookable only when `is_verified = true`. Suspended hotels are not public/bookable.

## 6. Security

- Role-based route protection: implemented.
- Owner management unlock after approval: implemented.
- Owner-only hotel data access: protected by Supabase RLS policies in the existing project.
- Customer public access limited to approved/active verified hotels: final migration included.
- Admin access: implemented.
- Final SQL enables RLS on every current `public` table.
- Booking RPC validates approval, verification, customer role, dates, capacity and inventory, with concurrency protection.

## Production email note

The email feature is implemented and tested. Resend requires a verified custom sending domain to deliver to arbitrary hotel-owner addresses. Until a domain is verified, `RESEND_TEST_EMAIL` can be used for test delivery. This is an external production configuration requirement, not missing application functionality.
