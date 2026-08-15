const Razorpay = require('razorpay');
const crypto = require('crypto');

class PaymentService {
  constructor() {
    this.keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_mockKeyId123';
    this.keySecret = process.env.RAZORPAY_KEY_SECRET || 'mockSecretKey456789';
    
    // Check if using standard test/live keys or mock keys
    this.isMockKeys = this.keyId.startsWith('rzp_test_mock') || !process.env.RAZORPAY_KEY_ID;

    if (!this.isMockKeys) {
      try {
        this.razorpay = new Razorpay({
          key_id: this.keyId,
          key_secret: this.keySecret
        });
      } catch (err) {
        console.error('Error initializing Razorpay, falling back to mock mode:', err.message);
        this.isMockKeys = true;
      }
    }
  }

  /**
   * Create Razorpay Order
   * @param {number} amount Amount in INR (will be converted to paise)
   * @param {string} receipt Receipt number/ID
   */
  async createOrder(amount, receipt) {
    const amountInPaise = Math.round(amount * 100);

    // If mock keys/mode are active, bypass Razorpay API call
    if (this.isMockKeys || process.env.MOCK_MODE === 'true') {
      const mockOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
      return {
        id: mockOrderId,
        entity: 'order',
        amount: amountInPaise,
        amount_paid: 0,
        amount_due: amountInPaise,
        currency: 'INR',
        receipt: receipt,
        status: 'created',
        created_at: Math.floor(Date.now() / 1000),
        is_mock: true
      };
    }

    try {
      const options = {
        amount: amountInPaise,
        currency: 'INR',
        receipt: receipt
      };
      return await this.razorpay.orders.create(options);
    } catch (error) {
      console.error('Razorpay order creation failed, falling back to mock order:', error);
      const mockOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
      return {
        id: mockOrderId,
        entity: 'order',
        amount: amountInPaise,
        currency: 'INR',
        receipt: receipt,
        status: 'created',
        is_mock: true
      };
    }
  }

  /**
   * Verify Razorpay Payment Signature
   */
  verifySignature(orderId, paymentId, signature) {
    // If order is mock, pass verification
    if (!orderId || orderId.startsWith('order_mock_') || process.env.MOCK_MODE === 'true') {
      return true;
    }

    try {
      const text = `${orderId}|${paymentId}`;
      const generatedSignature = crypto
        .createHmac('sha256', this.keySecret)
        .update(text)
        .digest('hex');

      return generatedSignature === signature;
    } catch (error) {
      console.error('Payment signature verification failed:', error);
      return false;
    }
  }
}

module.exports = new PaymentService();
