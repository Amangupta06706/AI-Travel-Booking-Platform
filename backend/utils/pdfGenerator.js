const PDFDocument = require('pdfkit');
const { generateQRCode } = require('./qrCodeGenerator');

/**
 * Generate E-Ticket PDF
 * @param {Object} booking Booking details
 * @param {Stream} res Response write stream
 */
const generateTicketPDF = async (booking, res) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });

      // Pipe to response stream
      doc.pipe(res);

      // Color scheme according to booking type
      let brandColor = '#4F46E5'; // Indigo default
      if (booking.bookingType === 'FLIGHT') brandColor = '#2563EB'; // Blue
      if (booking.bookingType === 'HOTEL') brandColor = '#059669';  // Emerald
      if (booking.bookingType === 'BUS') brandColor = '#D97706';    // Amber

      // 1. Draw header background
      doc.rect(0, 0, 595, 120).fill(brandColor);

      // Header Text
      doc.fillColor('#FFFFFF')
         .font('Helvetica-Bold')
         .fontSize(24)
         .text('TravelEase', 50, 40)
         .fontSize(10)
         .font('Helvetica')
         .text('Your Smart Travel Booking Companion', 50, 70);

      // Ticket Type label
      doc.font('Helvetica-Bold')
         .fontSize(14)
         .text(`${booking.bookingType} CONFIRMATION`, 380, 45, { align: 'right', width: 165 })
         .fontSize(10)
         .font('Helvetica')
         .text(`PNR/ID: ${booking.bookingId}`, 380, 65, { align: 'right', width: 165 });

      // 2. Main Content Layout
      let startY = 150;
      doc.fillColor('#1F2937'); // Charcoal

      // Status Banner
      doc.rect(50, startY, 495, 30).fill('#F3F4F6');
      doc.fillColor('#111827')
         .font('Helvetica-Bold')
         .fontSize(11)
         .text(`Booking Status: ${booking.bookingStatus}  |  Payment Status: ${booking.paymentStatus}`, 65, startY + 10);

      startY += 50;

      // Details Columns
      doc.fillColor('#1F2937');
      doc.font('Helvetica-Bold').fontSize(14).text('Travel & Booking Details', 50, startY);
      doc.moveTo(50, startY + 20).lineTo(545, startY + 20).stroke('#E5E7EB');

      startY += 30;

      // Render details based on type
      if (booking.bookingType === 'FLIGHT' || booking.bookingType === 'BUS') {
        const details = booking.travelDetails;
        doc.fontSize(10).font('Helvetica')
           .text('Operator/Carrier:', 50, startY)
           .font('Helvetica-Bold')
           .text(details.carrier || 'N/A', 150, startY)
           
           .font('Helvetica')
           .text('Number/Type:', 50, startY + 20)
           .font('Helvetica-Bold')
           .text(details.number || 'N/A', 150, startY + 20)

           .font('Helvetica')
           .text('From:', 50, startY + 40)
           .font('Helvetica-Bold')
           .text(details.from || 'N/A', 150, startY + 40)

           .font('Helvetica')
           .text('To:', 50, startY + 60)
           .font('Helvetica-Bold')
           .text(details.to || 'N/A', 150, startY + 60);

        doc.font('Helvetica')
           .text('Departure Date:', 300, startY)
           .font('Helvetica-Bold')
           .text(new Date(details.departureTime).toLocaleString() || 'N/A', 400, startY)
           
           .font('Helvetica')
           .text('Arrival Date:', 300, startY + 20)
           .font('Helvetica-Bold')
           .text(new Date(details.arrivalTime).toLocaleString() || 'N/A', 400, startY + 20)

           .font('Helvetica')
           .text('Selected Seats:', 300, startY + 40)
           .font('Helvetica-Bold')
           .text(booking.seatDetails ? booking.seatDetails.join(', ') : 'N/A', 400, startY + 40);
        
        startY += 90;

        // Passenger Table
        doc.font('Helvetica-Bold').fontSize(12).text('Passenger Details', 50, startY);
        doc.moveTo(50, startY + 15).lineTo(545, startY + 15).stroke('#E5E7EB');
        startY += 25;

        doc.fontSize(9).font('Helvetica-Bold')
           .text('S.No.', 50, startY)
           .text('Passenger Name', 100, startY)
           .text('Age', 300, startY)
           .text('Gender', 380, startY)
           .text('Seat No.', 460, startY);
        
        doc.moveTo(50, startY + 12).lineTo(545, startY + 12).stroke('#F3F4F6');
        startY += 18;

        booking.passengerDetails.forEach((p, idx) => {
          doc.font('Helvetica').fontSize(9)
             .text(idx + 1, 50, startY)
             .text(p.name, 100, startY)
             .text(p.age, 300, startY)
             .text(p.gender, 380, startY)
             .text(p.seatNo || 'N/A', 460, startY);
          startY += 15;
        });

      } else if (booking.bookingType === 'HOTEL') {
        const details = booking.hotelDetails;
        doc.fontSize(10).font('Helvetica')
           .text('Hotel Name:', 50, startY)
           .font('Helvetica-Bold')
           .text(booking.travelDetails.carrier || 'N/A', 150, startY)
           
           .font('Helvetica')
           .text('Address/Location:', 50, startY + 20)
           .font('Helvetica-Bold')
           .text(booking.travelDetails.from || 'N/A', 150, startY + 20)

           .font('Helvetica')
           .text('Room Type:', 50, startY + 40)
           .font('Helvetica-Bold')
           .text(details.roomType || 'N/A', 150, startY + 40)

           .font('Helvetica')
           .text('Total Rooms Booked:', 50, startY + 60)
           .font('Helvetica-Bold')
           .text(details.rooms || '1', 150, startY + 60);

        doc.font('Helvetica')
           .text('Check-in Date:', 300, startY)
           .font('Helvetica-Bold')
           .text(new Date(details.checkIn).toLocaleDateString() || 'N/A', 400, startY)
           
           .font('Helvetica')
           .text('Check-out Date:', 300, startY + 20)
           .font('Helvetica-Bold')
           .text(new Date(details.checkOut).toLocaleDateString() || 'N/A', 400, startY + 20)

           .font('Helvetica')
           .text('Guests Total:', 300, startY + 40)
           .font('Helvetica-Bold')
           .text(details.guests || '1', 400, startY + 40);

        startY += 90;

        // Guest Table
        doc.font('Helvetica-Bold').fontSize(12).text('Guest Details', 50, startY);
        doc.moveTo(50, startY + 15).lineTo(545, startY + 15).stroke('#E5E7EB');
        startY += 25;

        doc.fontSize(9).font('Helvetica-Bold')
           .text('S.No.', 50, startY)
           .text('Guest Name', 100, startY)
           .text('Age', 300, startY)
           .text('Gender', 380, startY);
        
        doc.moveTo(50, startY + 12).lineTo(545, startY + 12).stroke('#F3F4F6');
        startY += 18;

        booking.guestDetails.forEach((g, idx) => {
          doc.font('Helvetica').fontSize(9)
             .text(idx + 1, 50, startY)
             .text(g.name, 100, startY)
             .text(g.age || 'N/A', 300, startY)
             .text(g.gender || 'N/A', 380, startY);
          startY += 15;
        });
      }

      startY += 30;

      // Price & Payment Row
      doc.font('Helvetica-Bold').fontSize(12).text('Payment Summary', 50, startY);
      doc.moveTo(50, startY + 15).lineTo(545, startY + 15).stroke('#E5E7EB');
      startY += 25;

      doc.font('Helvetica').fontSize(10)
         .text('Transaction Fee:', 50, startY)
         .text('INR 0.00', 150, startY)
         .text('Total Amount Paid:', 300, startY)
         .font('Helvetica-Bold')
         .text(`INR ${booking.totalAmount.toLocaleString()}`, 400, startY);

      if (booking.paymentId) {
        doc.font('Helvetica').fontSize(10)
           .text('Payment ID:', 50, startY + 20)
           .font('Helvetica-Bold')
           .text(booking.paymentId, 150, startY + 20);
      }

      // 3. QR Code & Footer
      try {
        const qrContent = `TravelEase Verification\nPNR: ${booking.bookingId}\nType: ${booking.bookingType}\nAmount: INR ${booking.totalAmount}\nStatus: ${booking.bookingStatus}`;
        const qrDataURI = await generateQRCode(qrContent);

        // Convert base64 data uri to buffer
        const base64Data = qrDataURI.replace(/^data:image\/png;base64,/, '');
        const imgBuffer = Buffer.from(base64Data, 'base64');

        // Draw QR code image on right bottom side
        doc.image(imgBuffer, 440, startY + 50, { width: 100 });
      } catch (qrErr) {
        console.error('Error drawing QR Code in PDF:', qrErr);
      }

      // Help Text
      doc.fillColor('#6B7280')
         .font('Helvetica')
         .fontSize(8)
         .text('Need help with your booking? Contact support at support@travelease.com or call +1800-T-EASE.', 50, startY + 120)
         .text('Thank you for choosing TravelEase for your journey!', 50, startY + 135);

      // Finalize document
      doc.end();
      resolve();
    } catch (err) {
      console.error('PDF generation error:', err);
      reject(err);
    }
  });
};

module.exports = { generateTicketPDF };
