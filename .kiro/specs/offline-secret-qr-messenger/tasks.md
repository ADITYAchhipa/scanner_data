# Tasks

## 1. Project Setup and Configuration
- [x] 1.1 Initialize Vite + React project with `npm create vite@latest`
- [x] 1.2 Install dependencies: tailwindcss, postcss, autoprefixer, crypto-js, qrcode, html5-qrcode, vite-plugin-pwa, react-router-dom
- [x] 1.3 Install dev dependencies: vitest, @testing-library/react, @testing-library/jest-dom, jsdom, fast-check
- [x] 1.4 Configure Tailwind CSS (tailwind.config.js, postcss.config.js, import in index.css)
- [x] 1.5 Configure vite-plugin-pwa in vite.config.js with offline caching strategy
- [x] 1.6 Configure Vitest in vite.config.js (test environment: jsdom)
- [x] 1.7 Create project folder structure (pages/, components/, utils/)

## 2. Encryption Utility
- [x] 2.1 Implement `encryptMessage(message, password, options)` in `src/utils/encrypt.js`
- [x] 2.2 Add input validation (throw ValidationError for empty/whitespace message or password)
- [x] 2.3 Implement AES encryption via CryptoJS with password string (auto PBKDF2)
- [x] 2.4 Build inner payload object with optional fields (expiry, sender, createdAt, hash, messageId)
- [x] 2.5 Wrap ciphertext in outer payload JSON `{"version":1, "data":"..."}`
- [x] 2.6 Add payload size check (throw PayloadTooLargeError if >2953 bytes)

## 3. Decryption Utility
- [x] 3.1 Implement `decryptMessage(payloadJson, password)` in `src/utils/decrypt.js`
- [x] 3.2 Add payload format validation (parse JSON, check version and data fields)
- [x] 3.3 Implement AES decryption via CryptoJS with password string
- [x] 3.4 Detect wrong password (empty/invalid decrypted result → throw DecryptionError)
- [x] 3.5 Implement expiry check (throw ExpiredError if past expiry timestamp)
- [x] 3.6 Implement one-time-read check (throw AlreadyReadError if messageId in localStorage)
- [x] 3.7 Implement integrity verification (recompute SHA-256, compare to stored hash)
- [x] 3.8 Return DecryptResult object with message and optional metadata

## 4. Filename Utility
- [x] 4.1 Implement `generateFilename(date)` function that produces a descriptive filename with timestamp

## 5. MessageForm Component
- [x] 5.1 Create `src/components/MessageForm.jsx` with message textarea, password input, submit button
- [x] 5.2 Add optional fields: expiry date picker, sender name input, integrity toggle, one-time-read toggle
- [x] 5.3 Implement client-side validation with inline error messages
- [x] 5.4 Call `onSubmit` prop with validated inputs

## 6. QRDisplay Component
- [x] 6.1 Create `src/components/QRDisplay.jsx` that renders QR code from payload using `qrcode` library
- [x] 6.2 Implement download button that converts canvas to PNG and triggers download with timestamped filename
- [x] 6.3 Disable download button when no payload is available

## 7. QRScanner Component
- [x] 7.1 Create `src/components/QRScanner.jsx` using `html5-qrcode` library
- [x] 7.2 Implement camera start/stop controls
- [x] 7.3 Call `onScan` prop with decoded data on successful scan, stop camera
- [x] 7.4 Handle camera access errors via `onError` prop

## 8. Generate QR Page
- [x] 8.1 Create `src/pages/GenerateQR.jsx` with page state management
- [x] 8.2 Wire MessageForm → encryptMessage → QRDisplay flow
- [x] 8.3 Display error messages from encryption/validation failures
- [x] 8.4 Show success state with QR code and download option

## 9. Scan QR Page
- [x] 9.1 Create `src/pages/ScanQR.jsx` with page state management
- [x] 9.2 Wire QRScanner → payload validation → password prompt flow
- [x] 9.3 Wire password submission → decryptMessage → message display flow
- [x] 9.4 Display error messages (invalid QR, wrong password, expired, already read)
- [x] 9.5 Display decrypted message with optional metadata (sender, createdAt, integrity status)

## 10. App Shell and Navigation
- [x] 10.1 Create `src/App.jsx` with React Router (routes for /generate and /scan)
- [x] 10.2 Add navigation bar/tabs to switch between Generate and Scan pages
- [x] 10.3 Style with Tailwind CSS for responsive layout (mobile + desktop)
- [x] 10.4 Set up `src/main.jsx` entry point with BrowserRouter

## 11. PWA Configuration
- [x] 11.1 Configure manifest.json (name, icons, theme color, start_url)
- [x] 11.2 Verify vite-plugin-pwa service worker registers and caches assets
- [x] 11.3 Test offline functionality works after initial load

## 12. Property-Based Tests
- [x] 12.1 Write property test: encryption round-trip (Property 1)
- [x] 12.2 Write property test: input validation rejects whitespace (Property 2)
- [x] 12.3 Write property test: wrong password fails decryption (Property 3)
- [x] 12.4 Write property test: invalid payload format rejected (Property 4)
- [x] 12.5 Write property test: payload size validation (Property 5)
- [x] 12.6 Write property test: expired messages rejected (Property 7)
- [x] 12.7 Write property test: one-time read enforced (Property 8)
- [x] 12.8 Write property test: metadata round-trip (Property 9)
- [x] 12.9 Write property test: integrity verification passes for unmodified messages (Property 10)
- [x] 12.10 Write property test: download filename contains timestamp (Property 11)

## 13. Unit Tests
- [x] 13.1 Write unit tests for encrypt.js (specific examples, error cases)
- [x] 13.2 Write unit tests for decrypt.js (specific examples, error cases, edge cases)
- [x] 13.3 Write unit tests for filename utility
- [x] 13.4 Write component tests for MessageForm (validation, submission)
- [x] 13.5 Write component tests for QRDisplay (render states, download button)
- [x] 13.6 Write component tests for QRScanner (error handling)
