import { useState } from 'react';

/**
 * MessageForm component for composing and encrypting secret messages.
 *
 * @param {Object} props
 * @param {function} props.onSubmit - Called with (message, password, options) on valid submission
 * @param {boolean} props.loading - Whether the form is in a loading state
 */
export default function MessageForm({ onSubmit, loading }) {
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [expiry, setExpiry] = useState('');
  const [sender, setSender] = useState('');
  const [includeIntegrity, setIncludeIntegrity] = useState(false);
  const [oneTimeRead, setOneTimeRead] = useState(false);
  const [errors, setErrors] = useState({});

  function validate() {
    const newErrors = {};
    if (!message.trim()) {
      newErrors.message = 'Message is required';
    }
    if (!password.trim()) {
      newErrors.password = 'Password is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validate()) return;

    const options = {};
    if (expiry) {
      options.expiry = new Date(expiry).toISOString();
    }
    if (sender.trim()) {
      options.sender = sender.trim();
    }
    if (includeIntegrity) {
      options.includeIntegrity = true;
    }
    if (oneTimeRead) {
      options.oneTimeRead = true;
    }

    onSubmit(message, password, options);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Message textarea */}
      <div>
        <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
          Secret Message
        </label>
        <textarea
          id="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Enter your secret message..."
          rows={4}
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        {errors.message && (
          <p className="mt-1 text-sm text-red-600">{errors.message}</p>
        )}
      </div>

      {/* Password input */}
      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
          Password
        </label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter encryption password"
          className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        />
        {errors.password && (
          <p className="mt-1 text-sm text-red-600">{errors.password}</p>
        )}
      </div>

      {/* Advanced Options toggle */}
      <div>
        <button
          type="button"
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="text-sm text-blue-600 hover:text-blue-800 font-medium"
        >
          {showAdvanced ? '▾ Hide Advanced Options' : '▸ Advanced Options'}
        </button>
      </div>

      {/* Advanced Options section */}
      {showAdvanced && (
        <div className="space-y-3 rounded-md border border-gray-200 bg-gray-50 p-4">
          {/* Expiry date picker */}
          <div>
            <label htmlFor="expiry" className="block text-sm font-medium text-gray-700 mb-1">
              Expiry Date
            </label>
            <input
              id="expiry"
              type="datetime-local"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Sender name input */}
          <div>
            <label htmlFor="sender" className="block text-sm font-medium text-gray-700 mb-1">
              Sender Name
            </label>
            <input
              id="sender"
              type="text"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              placeholder="Your name (optional)"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Integrity verification toggle */}
          <div className="flex items-center gap-2">
            <input
              id="integrity"
              type="checkbox"
              checked={includeIntegrity}
              onChange={(e) => setIncludeIntegrity(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="integrity" className="text-sm text-gray-700">
              Include integrity verification (SHA-256)
            </label>
          </div>

          {/* One-time read toggle */}
          <div className="flex items-center gap-2">
            <input
              id="oneTimeRead"
              type="checkbox"
              checked={oneTimeRead}
              onChange={(e) => setOneTimeRead(e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
            />
            <label htmlFor="oneTimeRead" className="text-sm text-gray-700">
              One-time read (message viewable only once per device)
            </label>
          </div>
        </div>
      )}

      {/* Submit button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? 'Generating...' : 'Generate QR'}
      </button>
    </form>
  );
}
