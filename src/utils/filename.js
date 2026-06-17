/**
 * Generates a descriptive filename with timestamp for QR code downloads.
 *
 * @param {Date} date - Date object to extract timestamp from
 * @returns {string} Filename in format "secret-qr-YYYY-MM-DD-HHmmss.png"
 */
export function generateFilename(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return `secret-qr-${year}-${month}-${day}-${hours}${minutes}${seconds}.png`;
}
