import { useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { generateFilename } from '../utils/filename.js';

/**
 * QRDisplay component that renders a QR code from a payload and provides download functionality.
 *
 * @param {Object} props
 * @param {string|null} props.payload - JSON string to encode as QR code, or null if no QR to display
 */
export default function QRDisplay({ payload }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (payload && canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, payload, {
        width: 256,
        margin: 2,
        errorCorrectionLevel: 'M',
      });
    }
  }, [payload]);

  function handleDownload() {
    if (!canvasRef.current || !payload) return;

    const dataUrl = canvasRef.current.toDataURL('image/png');
    const filename = generateFilename(new Date());

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="flex flex-col items-center space-y-4">
      {payload ? (
        <canvas ref={canvasRef} className="border border-gray-200 rounded-md" />
      ) : (
        <div className="w-64 h-64 flex items-center justify-center border-2 border-dashed border-gray-300 rounded-md text-gray-400 text-sm">
          QR code will appear here
        </div>
      )}

      <button
        onClick={handleDownload}
        disabled={!payload}
        className="rounded-md bg-green-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Download QR Code
      </button>
    </div>
  );
}
