# Smart Auto Shivamogga: progress

## Phase 1: accounts and roles (demo level)
Done:
- Passenger and driver registration, login, logout
- Super Administrator first-time setup; creates Police and Staff 1, 2, 3 accounts
- Separate dashboard per role, account disable and enable
- Salted PBKDF2 password hashes
- Driver verification, night pass, editable fares, complaint inspection and challan request

Limits:
- No backend: accounts and rides stay in one browser
- Role checks run in the browser and can be bypassed with developer tools
- New screens are in English only

## Pending
- App name and KA sample auto numbers
- Real night-time check and driver/auto photos
- Translate new screens
- Backend and database, signed QR, live tracking, real OTP and payment
