import { useState } from 'react';
import MessageForm from '../components/MessageForm.jsx';
import QRDisplay from '../components/QRDisplay.jsx';
import { encryptMessage } from '../utils/encrypt.js';

/**
 * GenerateQR page that orchestrates the message encryption and QR code generation flow.
 * Manages state for the encrypted payload, loading state, and error messages.
 */
export default function GenerateQR() {
  const [payload, setPayload] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(message, password, options) {
    setError(null);
    setPayload(null);
    setLoading(true);

    try {
      const encrypted = encryptMessage(message, password, options);
      setPayload(encrypted);
    } catch (err) {
      setError(err.message || 'An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">Generate Secret QR</h2>
        <p className="mt-1 text-sm text-gray-600">
          Encrypt a message and generate a QR code to share securely.
        </p>
      </div>

      <MessageForm onSubmit={handleSubmit} loading={loading} />

      {error && (
        <div className="rounded-md bg-red-50 border border-red-200 p-4" role="alert">
          <div className="flex">
            <svg className="h-5 w-5 text-red-400 shrink-0" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
            </svg>
            <p className="ml-3 text-sm text-red-700">{error}</p>
          </div>
        </div>
      )}

      {payload && (
        <div className="rounded-md bg-green-50 border border-green-200 p-4 text-center">
          <p className="text-sm font-medium text-green-800 mb-4">
            QR code generated successfully!
          </p>
          <QRDisplay payload={payload} />
        </div>
      )}

      {!payload && !error && (
        <QRDisplay payload={null} />
      )}
    </div>
  );
}
