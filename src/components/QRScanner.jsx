import { useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

const SCANNER_CONTAINER_ID = 'qr-scanner-container';

/**
 * QRScanner component that uses the device camera to scan QR codes.
 *
 * @param {Object} props
 * @param {function} props.onScan - Called with decoded data string on successful scan
 * @param {function} props.onError - Called with error message string on camera/scan errors
 * @param {boolean} props.active - Whether the scanner should be actively scanning
 */
export default function QRScanner({ onScan, onError, active }) {
  const scannerRef = useRef(null);
  const isRunningRef = useRef(false);

  useEffect(() => {
    if (active) {
      startScanner();
    } else {
      stopScanner();
    }

    return () => {
      stopScanner();
    };
  }, [active]);

  async function startScanner() {
    if (isRunningRef.current) return;

    try {
      const scanner = new Html5Qrcode(SCANNER_CONTAINER_ID);
      scannerRef.current = scanner;

      await scanner.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          onScan(decodedText);
          stopScanner();
        },
        () => {
          // Ignore scan failures (no QR detected in frame)
        }
      );

      isRunningRef.current = true;
    } catch (err) {
      const errorMessage =
        err?.message || 'Camera access denied or unavailable';
      onError(errorMessage);
    }
  }

  async function stopScanner() {
    if (scannerRef.current && isRunningRef.current) {
      try {
        await scannerRef.current.stop();
      } catch {
        // Ignore stop errors (scanner may already be stopped)
      }
      isRunningRef.current = false;
    }
  }

  return (
    <div className="flex flex-col items-center space-y-4">
      <div
        id={SCANNER_CONTAINER_ID}
        className="w-full max-w-sm rounded-md overflow-hidden border border-gray-200"
      />

      {!active && (
        <p className="text-sm text-gray-500">
          Camera is inactive. Start scanning to enable.
        </p>
      )}
    </div>
  );
}
