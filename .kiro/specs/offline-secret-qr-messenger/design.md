# Design Document: Offline Secret QR Messenger

## Overview

Offline Secret QR Messenger is a fully client-side React PWA that encrypts messages into QR codes and decrypts them via scanning. The application has zero server dependencies — all encryption, QR generation, and scanning happen in-browser. After initial load, vite-plugin-pwa caches all assets for complete offline functionality.

The system follows a simple two-page architecture: a Generate page (encrypt + produce QR) and a Scan page (scan QR + decrypt). Data flows unidirectionally through utility functions with no shared mutable state.

## Architecture

```mermaid
graph TD
    subgraph "Generate Flow"
        A[MessageForm] -->|message, password, options| B[encrypt.js]
        B -->|ciphertext| C[QRDisplay]
        C -->|canvas| D[QR Download]
    end

    subgraph "Scan Flow"
        E[QRScanner] -->|payload JSON| F[Payload Validation]
        F -->|ciphertext| G[decrypt.js]
        G -->|plaintext| H[Message Display]
    end

    subgraph "Infrastructure"
        I[vite-plugin-pwa] -->|service worker| J[Offline Cache]
        K[React Router] -->|navigation| L[App Shell]
    end
```

The architecture is intentionally flat — no state management library, no context providers beyond routing. Each page owns its local state and calls pure utility functions for crypto operations.

## Components and Interfaces

### Pages

#### `GenerateQR.jsx`
Top-level page managing the generate flow state.

```jsx
// State: message, password, ciphertext, qrPayload, error, options
// Orchestrates: validation → encryption → QR rendering → download
```

#### `ScanQR.jsx`
Top-level page managing the scan and decrypt flow.

```jsx
// State: scannedPayload, password, decryptedMessage, error, scannerActive
// Orchestrates: scanning → validation → password prompt → decryption → display
```

### Components

#### `MessageForm.jsx`
```jsx
// Props:
//   onSubmit(message: string, password: string, options: EncryptOptions): void
//   loading: boolean
// Renders: textarea, password input, optional fields (expiry, sender, integrity toggle), submit button
// Validates: non-empty message, non-empty password
```

#### `QRDisplay.jsx`
```jsx
// Props:
//   payload: string | null    // JSON string to encode
//   onDownload(): void
// Renders: QR code canvas via 'qrcode' library, download button
// Download button disabled when payload is null
```

#### `QRScanner.jsx`
```jsx
// Props:
//   onScan(data: string): void
//   onError(error: string): void
//   active: boolean
// Renders: camera preview via 'html5-qrcode', start/stop controls
// Stops camera stream after successful scan
```

### Utility Functions

#### `encrypt.js`
```js
/**
 * Encrypts a message with a password using AES-256 with PBKDF2 key derivation.
 * 
 * @param {string} message - Plaintext message to encrypt
 * @param {string} password - User-provided password
 * @param {EncryptOptions} [options] - Optional metadata/features
 * @returns {string} JSON payload string: {"version":1, "data":"<ciphertext>"}
 * @throws {Error} If message or password is empty
 */
export function encryptMessage(message, password, options = {}) {}

/**
 * @typedef {Object} EncryptOptions
 * @property {string} [expiry] - ISO timestamp for self-destruct
 * @property {string} [sender] - Sender name for metadata
 * @property {boolean} [includeIntegrity] - Whether to include SHA-256 hash
 * @property {boolean} [oneTimeRead] - Whether to mark as one-time read
 */
```

#### `decrypt.js`
```js
/**
 * Decrypts a QR payload with the provided password.
 * 
 * @param {string} payloadJson - Raw JSON string from QR code
 * @param {string} password - User-provided password
 * @returns {DecryptResult} Decrypted message and metadata
 * @throws {PayloadError} If payload format is invalid
 * @throws {DecryptionError} If password is incorrect
 * @throws {ExpiredError} If message has expired
 * @throws {AlreadyReadError} If one-time read already consumed
 */
export function decryptMessage(payloadJson, password) {}

/**
 * @typedef {Object} DecryptResult
 * @property {string} message - Decrypted plaintext
 * @property {string} [sender] - Sender name if included
 * @property {string} [createdAt] - Creation timestamp if included
 * @property {boolean} [integrityValid] - Whether integrity check passed (null if not included)
 */
```

### Encryption Algorithm Detail

```
encrypt(message, password, options):
  1. Generate random 128-bit salt
  2. Derive key = PBKDF2(password, salt, iterations=10000, keySize=256/32)
  3. Build inner payload object:
     - plaintext: message
     - [expiry]: options.expiry if set
     - [sender]: options.sender if set
     - [createdAt]: new Date().toISOString() if sender set
     - [hash]: SHA256(message) if includeIntegrity
     - [messageId]: crypto.randomUUID() if oneTimeRead
  4. Serialize inner payload to JSON string
  5. ciphertext = AES.encrypt(innerPayloadJSON, derivedKey)
     (CryptoJS embeds salt+IV in the ciphertext string automatically)
  6. Return JSON.stringify({ version: 1, data: ciphertext.toString() })
```

```
decrypt(payloadJson, password):
  1. Parse outer payload JSON, validate version and data fields
  2. ciphertext = payload.data
  3. plaintext = AES.decrypt(ciphertext, password)
     (CryptoJS extracts salt+IV from ciphertext format automatically)
     Note: CryptoJS handles PBKDF2 internally when password string is passed
  4. Parse inner payload JSON from decrypted string
  5. Check expiry: if inner.expiry && Date.now() > new Date(inner.expiry), throw ExpiredError
  6. Check one-time-read: if inner.messageId, check localStorage
  7. Check integrity: if inner.hash, verify SHA256(inner.plaintext) === inner.hash
  8. If oneTimeRead, store messageId in localStorage
  9. Return { message: inner.plaintext, sender: inner.sender, createdAt: inner.createdAt, integrityValid }
```

**Important CryptoJS note:** When you pass a string password to `CryptoJS.AES.encrypt()`, it automatically uses PBKDF2 with a random salt to derive the key, and embeds the salt in the OpenSSL-compatible output format. The decrypt side just needs the same password string. This simplifies our implementation — we don't need to manually call PBKDF2 separately.

## Data Models

### QR Payload (Outer)
```json
{
  "version": 1,
  "data": "<Base64 ciphertext string from CryptoJS>"
}
```

### Inner Payload (encrypted content, before encryption)
```json
{
  "plaintext": "The secret message",
  "expiry": "2025-12-31T23:59:59.000Z",
  "sender": "Alice",
  "createdAt": "2025-01-15T10:30:00.000Z",
  "hash": "<SHA-256 hex digest of plaintext>",
  "messageId": "<UUID v4>"
}
```
Only `plaintext` is required. All other fields are optional based on sender choices.

### localStorage Schema
```json
{
  "qr-messenger-read-messages": ["<messageId-1>", "<messageId-2>"]
}
```

### QR Code Capacity Constraints
- Maximum QR code binary capacity: 2953 bytes
- Practical limit for Base64 payload + JSON wrapper: ~2500 characters
- The app validates payload size before QR generation


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Encryption round-trip

*For any* valid non-empty message string and non-empty password string, encrypting the message with the password and then decrypting the resulting payload with the same password SHALL produce the original message unchanged.

**Validates: Requirements 1.1, 1.2, 5.2, 6.1**

### Property 2: Input validation rejects invalid inputs

*For any* message that is empty or composed entirely of whitespace, OR any password that is empty or composed entirely of whitespace, the encrypt function SHALL throw a validation error and produce no ciphertext.

**Validates: Requirements 1.4, 1.5**

### Property 3: Wrong password fails decryption

*For any* valid message and two distinct passwords (encryptPassword ≠ decryptPassword), encrypting with encryptPassword and attempting to decrypt with decryptPassword SHALL result in a decryption error.

**Validates: Requirements 5.4**

### Property 4: Invalid payload format rejected

*For any* string that is either not valid JSON, or is valid JSON but lacks a "version" field or a "data" field, the decrypt function SHALL throw a PayloadError.

**Validates: Requirements 4.4**

### Property 5: Payload size validation

*For any* encrypted payload whose byte length exceeds 2953 bytes, the QR generation step SHALL throw an error indicating the message is too long.

**Validates: Requirements 2.3**

### Property 6: QR encoding round-trip

*For any* valid payload string within QR capacity limits, encoding it into a QR code and then decoding that QR code SHALL yield the identical payload string.

**Validates: Requirements 2.1, 6.2**

### Property 7: Expired messages rejected

*For any* message encrypted with an expiry timestamp in the past, decryption SHALL throw an ExpiredError and refuse to return the plaintext.

**Validates: Requirements 8.2, 8.3**

### Property 8: One-time read enforced

*For any* message encrypted with oneTimeRead enabled, if the message identifier already exists in localStorage, decryption SHALL throw an AlreadyReadError and refuse to return the plaintext.

**Validates: Requirements 9.3**

### Property 9: Metadata round-trip

*For any* valid message encrypted with a sender name, decrypting with the correct password SHALL return a result containing the original sender name and a valid createdAt ISO timestamp.

**Validates: Requirements 10.1, 10.2**

### Property 10: Integrity verification for unmodified messages

*For any* valid message encrypted with integrity verification enabled, decrypting with the correct password SHALL return integrityValid = true.

**Validates: Requirements 11.1, 11.2**

### Property 11: Download filename contains timestamp

*For any* Date object, the filename generation function SHALL produce a string containing a representation of that date's year, month, day, hour, minute, and second.

**Validates: Requirements 3.2**

## Error Handling

### Error Types

| Error | Thrown by | Trigger |
|-------|-----------|---------|
| `ValidationError` | `encryptMessage` | Empty/whitespace message or password |
| `PayloadError` | `decryptMessage` | Invalid JSON or missing version/data fields |
| `DecryptionError` | `decryptMessage` | Wrong password (CryptoJS returns empty/malformed result) |
| `ExpiredError` | `decryptMessage` | Message expiry timestamp exceeded |
| `AlreadyReadError` | `decryptMessage` | Message ID found in localStorage |
| `PayloadTooLargeError` | QR generation step | Payload exceeds 2953 bytes |
| `CameraError` | `QRScanner` | Camera access denied or unavailable |

### Error Handling Strategy

1. **Utility functions** (`encrypt.js`, `decrypt.js`) throw typed errors with descriptive messages
2. **Page components** catch errors in try/catch blocks and set error state
3. **Error display** uses inline error messages near the relevant form field/action area
4. **Camera errors** are caught by the QRScanner component and propagated via `onError` prop
5. **CryptoJS decryption failure detection**: When CryptoJS decrypts with a wrong password, it typically produces an empty string or throws. We detect this by checking if the decrypted result is empty or not valid JSON, then throw `DecryptionError`.

### Graceful Degradation

- If localStorage is unavailable (private browsing), one-time-read feature logs a warning but doesn't block decryption
- If camera is unavailable, the scan page shows a clear error message with instructions
- Payload validation is lenient on unknown fields (forward compatibility with future versions)

## Testing Strategy

### Unit Tests (Vitest)

Focus on specific examples and edge cases:
- Encryption produces different ciphertext each time (salt randomness)
- Specific known-good encrypt/decrypt pairs
- Validation error messages are correct
- Filename format for specific dates
- Payload validation with various malformed inputs
- localStorage interaction for one-time-read
- Component rendering states (loading, error, success)

### Property-Based Tests (fast-check + Vitest)

Library: **fast-check** (`fc`) with Vitest as test runner.

Configuration:
- Minimum 100 iterations per property test
- Each test tagged with: `Feature: offline-secret-qr-messenger, Property {N}: {title}`

Properties to implement:
1. Round-trip: `fc.string()` for message, `fc.string({minLength:1})` for password
2. Input validation: `fc.stringOf(fc.constantFrom(' ', '\t', '\n', '\r'))` for whitespace
3. Wrong password: two distinct `fc.string({minLength:1})` with `fc.pre(pw1 !== pw2)`
4. Invalid payload: `fc.string()` filtered to exclude valid payloads
5. Payload size: generate large messages that produce oversized payloads
6. QR round-trip: `fc.string({minLength:1, maxLength:2000})` for payloads within capacity
7. Expired messages: `fc.date({max: new Date(Date.now() - 1000)})` for past dates
8. One-time read: pre-populate localStorage, attempt decrypt
9. Metadata round-trip: `fc.string()` for sender, verify output contains it
10. Integrity check: `fc.string()` message with integrity enabled, verify integrityValid=true
11. Filename timestamp: `fc.date()` verify filename contains date components

### Test File Structure

```
src/
├── utils/
│   ├── encrypt.test.js      # Unit + property tests for encryption
│   ├── decrypt.test.js      # Unit + property tests for decryption
│   └── filename.test.js     # Filename generation tests
├── components/
│   ├── MessageForm.test.jsx # Component behavior tests
│   ├── QRDisplay.test.jsx   # QR display state tests
│   └── QRScanner.test.jsx   # Scanner error handling tests
```

### What Is NOT Tested via Properties

- Camera/browser API interactions (mocked in unit tests)
- PWA service worker caching (manual/E2E testing)
- UI responsiveness and styling (visual review)
- QR rendering timing (<2s requirement — performance test)
