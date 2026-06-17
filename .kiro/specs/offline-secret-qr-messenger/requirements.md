# Requirements Document

## Introduction

Offline Secret QR Messenger is a client-side React web application that enables users to encrypt secret messages into QR codes and decrypt them by scanning. The application uses AES encryption with PBKDF2 key derivation, requires no backend or database, and functions entirely offline after initial load via PWA support. The sender encrypts a message with a password, generates a QR code, and shares it. The receiver scans the QR code, enters the password, and reads the decrypted message.

## Glossary

- **App**: The Offline Secret QR Messenger web application running in the browser
- **Sender**: A user who creates an encrypted QR code containing a secret message
- **Receiver**: A user who scans and decrypts a QR code to read the secret message
- **Encryption_Engine**: The module responsible for AES encryption using PBKDF2-derived keys via CryptoJS
- **Decryption_Engine**: The module responsible for AES decryption using PBKDF2-derived keys via CryptoJS
- **QR_Generator**: The module responsible for encoding encrypted payload data into a QR code image
- **QR_Scanner**: The module responsible for reading QR code data from the device camera
- **QR_Downloader**: The module responsible for converting the QR code canvas to a downloadable PNG file
- **Payload**: The JSON object stored in the QR code with format `{"version":1, "data":"<ciphertext>"}`
- **PBKDF2**: Password-Based Key Derivation Function 2, used to derive a strong encryption key from a user password
- **PWA_Service_Worker**: The service worker registered by vite-plugin-pwa that caches application assets for offline use

## Requirements

### Requirement 1: Message Encryption

**User Story:** As a Sender, I want to encrypt a secret message with a password, so that only someone with the password can read the message.

#### Acceptance Criteria

1. WHEN the Sender submits a message and a password, THE Encryption_Engine SHALL derive an encryption key from the password using PBKDF2 with a random salt and a minimum of 10000 iterations
2. WHEN a PBKDF2-derived key is available, THE Encryption_Engine SHALL encrypt the message using AES-256 and return the ciphertext as a Base64-encoded string
3. THE Encryption_Engine SHALL perform all encryption operations in the browser without transmitting data to any server
4. IF the Sender submits an empty message, THEN THE App SHALL display a validation error indicating that a message is required
5. IF the Sender submits an empty password, THEN THE App SHALL display a validation error indicating that a password is required

### Requirement 2: QR Code Generation

**User Story:** As a Sender, I want to generate a QR code containing my encrypted message, so that I can share it with a Receiver.

#### Acceptance Criteria

1. WHEN the Encryption_Engine produces a ciphertext, THE QR_Generator SHALL encode a JSON payload with the format `{"version":1, "data":"<ciphertext>"}` into a QR code image
2. THE QR_Generator SHALL render the QR code as a visible image on the page within 2 seconds of encryption completion
3. IF the encrypted payload exceeds the maximum QR code capacity of 2953 bytes, THEN THE App SHALL display an error indicating that the message is too long to encode

### Requirement 3: QR Code Download

**User Story:** As a Sender, I want to download the generated QR code as a PNG image, so that I can share it through any channel.

#### Acceptance Criteria

1. WHEN the Sender clicks the download button, THE QR_Downloader SHALL convert the QR code canvas to a PNG file and trigger a browser download
2. THE QR_Downloader SHALL name the downloaded file with a descriptive filename including a timestamp
3. WHILE no QR code has been generated, THE App SHALL disable the download button

### Requirement 4: QR Code Scanning

**User Story:** As a Receiver, I want to scan a QR code using my device camera, so that I can extract the encrypted payload.

#### Acceptance Criteria

1. WHEN the Receiver initiates a scan, THE QR_Scanner SHALL request camera access and display a live camera preview
2. WHEN the QR_Scanner detects a valid QR code in the camera feed, THE QR_Scanner SHALL extract the encoded data and stop the camera stream
3. IF the device does not have a camera or camera access is denied, THEN THE App SHALL display an error message explaining that camera access is required for scanning
4. IF the scanned QR code does not contain a valid JSON payload with a "version" and "data" field, THEN THE App SHALL display an error indicating an invalid QR code format

### Requirement 5: Message Decryption

**User Story:** As a Receiver, I want to decrypt the scanned message by entering the correct password, so that I can read the secret message.

#### Acceptance Criteria

1. WHEN the QR_Scanner extracts a valid payload, THE App SHALL prompt the Receiver to enter the decryption password
2. WHEN the Receiver submits the password, THE Decryption_Engine SHALL derive the decryption key using PBKDF2 and attempt AES decryption of the ciphertext
3. WHEN decryption succeeds, THE App SHALL display the original plaintext message to the Receiver
4. IF the Receiver enters an incorrect password, THEN THE App SHALL display an error indicating that decryption failed due to an incorrect password
5. THE Decryption_Engine SHALL perform all decryption operations in the browser without transmitting data to any server

### Requirement 6: Encryption Round-Trip Integrity

**User Story:** As a developer, I want to verify that encryption and decryption are inverse operations, so that messages are never lost or corrupted.

#### Acceptance Criteria

1. FOR ALL valid messages and passwords, THE Decryption_Engine SHALL produce the original message when given the ciphertext from the Encryption_Engine and the same password (round-trip property)
2. FOR ALL valid payloads, THE QR_Generator SHALL produce a QR code that, when scanned by the QR_Scanner, yields the identical payload (encoding round-trip property)

### Requirement 7: Offline Support (PWA)

**User Story:** As a user, I want the application to work without an internet connection after initial load, so that I can encrypt and decrypt messages anywhere.

#### Acceptance Criteria

1. WHEN the App is loaded for the first time, THE PWA_Service_Worker SHALL cache all application assets required for offline operation
2. WHILE the device has no internet connection, THE App SHALL serve all pages and functionality from the service worker cache
3. THE App SHALL be installable as a standalone application on supported devices via the browser's PWA install prompt
4. WHEN the App is launched offline, THE App SHALL provide full encryption, QR generation, scanning, and decryption functionality

### Requirement 8: Self-Destruct Message (Optional)

**User Story:** As a Sender, I want to set an expiry date on my message, so that the message cannot be read after a specified time.

#### Acceptance Criteria

1. WHERE the self-destruct feature is enabled, THE Encryption_Engine SHALL include an "expiry" timestamp field in the payload before encryption
2. WHEN the Decryption_Engine decrypts a payload containing an "expiry" field, THE App SHALL compare the expiry timestamp to the current device time
3. IF the current device time exceeds the expiry timestamp, THEN THE App SHALL display a message indicating that the message has expired and refuse to display the plaintext

### Requirement 9: One-Time Read (Optional)

**User Story:** As a Sender, I want my message to be viewable only once per device, so that repeated access is prevented.

#### Acceptance Criteria

1. WHERE the one-time read feature is enabled, THE Encryption_Engine SHALL include a unique message identifier in the payload
2. WHEN a message is successfully decrypted, THE App SHALL store the message identifier in localStorage to mark the message as read
3. IF the message identifier already exists in localStorage, THEN THE App SHALL display a message indicating the message has already been read on this device and refuse to display the plaintext

### Requirement 10: Hidden Metadata (Optional)

**User Story:** As a Sender, I want to include my name and a creation date in the encrypted payload, so that the Receiver knows who sent the message and when.

#### Acceptance Criteria

1. WHERE the hidden metadata feature is enabled, THE Encryption_Engine SHALL include "sender" and "createdAt" fields in the payload before encryption
2. WHEN the Decryption_Engine decrypts a payload containing metadata fields, THE App SHALL display the sender name and creation date alongside the decrypted message

### Requirement 11: Message Integrity Verification (Optional)

**User Story:** As a Receiver, I want to verify that the QR code has not been tampered with, so that I can trust the message content.

#### Acceptance Criteria

1. WHERE the integrity verification feature is enabled, THE Encryption_Engine SHALL compute a SHA-256 hash of the plaintext message and include the hash in the payload before encryption
2. WHEN the Decryption_Engine decrypts a payload containing a hash field, THE App SHALL recompute the SHA-256 hash of the decrypted message and compare it to the stored hash
3. IF the computed hash does not match the stored hash, THEN THE App SHALL display a warning indicating the message integrity check failed

### Requirement 12: Navigation and User Interface

**User Story:** As a user, I want clear navigation between the QR generation and scanning pages, so that I can easily use the application.

#### Acceptance Criteria

1. THE App SHALL provide a navigation mechanism to switch between the Generate QR page and the Scan QR page
2. THE App SHALL display the currently active page clearly to the user
3. THE App SHALL be responsive and usable on both desktop and mobile devices
