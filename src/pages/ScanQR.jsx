import { useState } from 'react';
import QRScanner from '../components/QRScanner.jsx';
import { decryptMessage, PayloadError, DecryptionError, ExpiredError, AlreadyReadError } from '../utils/decrypt.js';

/**
 * ScanQR page that orchestrates the QR scanning, password input, and decryption flow.
 * Uses a step-based state machine: scanning → password → result.
 */
export default function ScanQR() {
  const [scannerActive, setScannerActive] = useState(false);
  const [scannedPayload, setScannedPayload] = useState(null);
  const [password, setPassword] = useState('');
  const [decryptedResult, setDecryptedResult] = useState(null);
  const [error, setError] = useState(null);
  const [step, setStep] = useState('scanning'); // scanning | password | result

  function handleScan(data) {
    setScannerActive(false);
    setScannedPayload(data);
    setError(null);
    setStep('password');
  }

  function handleScanError(errorMessage) {
    setScannerActive(false);
    setError(`Camera error: ${errorMessage}`);
  }

  function handleDecrypt(e) {
    e.preventDefault();
    setError(null);

    if (!password.trim()) {
      setError('Please enter a password');
      return;
    }

    try {
      const result = decryptMessage(scannedPayload, password);
      setDecryptedResult(result);
      setStep('result');
    } catch (err) {
      if (err instanceof PayloadError) {
        setError(`Invalid QR code: ${err.message}`);
      } else if (err instanceof DecryptionError) {
        setError('Wrong password. Please try again.');
      } else if (err instanceof ExpiredError) {
        setError('This message has expired and can no longer be read.');
      } else if (err instanceof AlreadyReadError) {
        setError('This message has already been read and cannot be viewed again.');
      } else {
        setError(err.message || 'An unexpected error occurred');
      }
    }
  }

  function handleReset() {
    setScannerActive(false);
    setScannedPayload(null);
    setPassword('');
    setDecryptedResult(null);
    setError(null);
    setStep('scanning');
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">Scan Secret QR</h2>
        <p className="mt-1 text-sm text-gray-600">
          Scan a QR code and enter the password to decrypt the message.
        </p>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 p-4" role="alert">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
            </svg>
            <p className="ml-3 text-sm text-red-700">{error}</p>
          </div>
          <button
            onClick={handleReset}
            className="mt-3 text-sm font-medium text-red-700 hover:text-red-900 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Step 1: Scanning */}
      {step === 'scanning' && (
        <div className="space-y-4">
          {!scannerActive ? (
            <div className="text-center">
              <button
                onClick={() => { setError(null); setScannerActive(true); }}
                className="rounded-md bg-blue-600 px-6 py-3 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Start Scanner
              </button>
            </div>
          ) : (
            <QRScanner
              onScan={handleScan}
              onError={handleScanError}
              active={scannerActive}
            />
          )}
        </div>
      )}

      {/* Step 2: Password input */}
      {step === 'password' && (
        <div className="space-y-4">
          <div className="rounded-md bg-blue-50 border border-blue-200 p-4 text-center">
            <p className="text-sm text-blue-800">
              QR code scanned successfully. Enter the password to decrypt.
            </p>
          </div>

          <form onSubmit={handleDecrypt} className="space-y-4">
            <div>
              <label htmlFor="decrypt-password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                id="decrypt-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter decryption password"
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                autoFocus
              />
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                Decrypt
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-md bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Step 3: Result display */}
      {step === 'result' && decryptedResult && (
        <div className="space-y-4">
          <div className="rounded-md bg-green-50 border border-green-200 p-6">
            <h3 className="text-sm font-medium text-green-800 mb-3">Decrypted Message</h3>
            <p className="text-gray-900 whitespace-pre-wrap break-words bg-white rounded-md p-4 border border-green-100">
              {decryptedResult.message}
            </p>

            {/* Metadata */}
            {(decryptedResult.sender || decryptedResult.createdAt || decryptedResult.integrityValid !== null) && (
              <div className="mt-4 space-y-2 border-t border-green-200 pt-4">
                {decryptedResult.sender && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">From:</span> {decryptedResult.sender}
                  </p>
                )}
                {decryptedResult.createdAt && (
                  <p className="text-sm text-gray-600">
                    <span className="font-medium">Created:</span>{' '}
                    {new Date(decryptedResult.createdAt).toLocaleString()}
                  </p>
                )}
                {decryptedResult.integrityValid !== null && (
                  <p className={`text-sm font-medium ${decryptedResult.integrityValid ? 'text-green-700' : 'text-red-700'}`}>
                    {decryptedResult.integrityValid ? '✓ Integrity verified' : '✗ Integrity check failed'}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="text-center">
            <button
              onClick={handleReset}
              className="rounded-md bg-gray-200 px-6 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2"
            >
              Scan Another
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
