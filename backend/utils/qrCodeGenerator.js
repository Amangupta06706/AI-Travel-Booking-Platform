const QRCode = require('qrcode');

const generateQRCode = async (text) => {
  try {
    // Generates a base64 Data URI representing the QR Code image
    return await QRCode.toDataURL(text);
  } catch (error) {
    console.error('Failed to generate QR Code data URI:', error);
    throw error;
  }
};

module.exports = { generateQRCode };
