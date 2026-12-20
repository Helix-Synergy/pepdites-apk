# Peptides APK backend security deployment

Configure these backend-host environment variables:

- `MONGO_URI`: production MongoDB connection string.
- `JWT_SECRET`: a new randomly generated secret with at least 32 characters.
- `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`: Razorpay API credentials.
- `RAZORPAY_WEBHOOK_SECRET`: the webhook secret configured for this endpoint in the Razorpay Dashboard.
- `ALLOWED_ORIGINS`: comma-separated exact browser origins (for the mobile app, include any required web origins; do not use a wildcard).
- `CLIENT_URL`: public client URL used in payment-link callbacks, if payment links use a callback.
- `STUDENT_REGISTRATION_FEE_INR` and `FACULTY_REGISTRATION_FEE_INR`: optional server-side fee overrides; defaults are ₹500 and ₹1,000, matching the current mobile registration UI.

## Administrator account

The default role for newly registered accounts is `user`. Promote only designated trusted accounts to `admin` or `superadmin` in the database through a controlled administrative process. Never accept a role value from public registration data. The admin role is required for registration/contact/collaboration exports, payment synchronization and payment listing, event creation/deletion, and private upload retrieval. The public student/faculty payment-link creation route uses a fixed server-side fee by registration type and is rate-limited; the amount submitted by the client is ignored.

Admin clients must send the authenticated user's JWT in `Authorization: Bearer <token>`. Do not put a service-level admin secret in the mobile app or browser bundle.

## Private uploaded files

The public static `/uploads` mount has been removed. Private images/payment screenshots are retrieved through `GET /uploads/:filename` using an administrator JWT. Update any admin dashboard that previously used direct public upload paths to call this authenticated route. Public web pages should never expose the payment screenshots or other private material.

## Razorpay setup and outstanding pricing work

Configure the Razorpay webhook URL as `/api/payment/webhook` and set the same webhook signing secret in `RAZORPAY_WEBHOOK_SECRET`. Requests without a valid signature over the exact raw request body are rejected in every environment.

The public mobile registration payment-link endpoint derives the fee from `STUDENT_REGISTRATION_FEE_INR` or `FACULTY_REGISTRATION_FEE_INR` (defaults ₹500 and ₹1,000). The ordinary checkout order endpoint still accepts a bounded amount from the client because its complete fee/product mapping is not represented in this app's source. Before using that order endpoint for production collection, move all fee calculation to a server-owned fee table keyed by product/registration type; do not treat the amount posted by the browser as authoritative. The current public payment-link limiter is per-process; use a shared store (such as Redis) if the service runs multiple instances.

Changing `JWT_SECRET` invalidates all existing sessions. Rotate any previously exposed credentials and re-login trusted users after deployment.
