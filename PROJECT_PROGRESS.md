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

## Phase 2: name, KA numbers, night check
Done:
- App renamed to Smart Auto Shivamogga
- Sample auto numbers use KA 14
- Night fare and night pass apply automatically from 10 pm to 6 am (device clock)

## Pending
- Driver and auto photos
- Translate new screens
- Backend and database, signed QR, live tracking, real OTP and payment
