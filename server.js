import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import cors from 'cors';

const app = express();
app.use(express.json());
app.use(cors());

// Initialize Razorpay Instance with your API keys
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_live_T7O6m4yYSY6V1v',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'Ofu7cSI2BWp1nBBSuloOW3QS',
});

// Route to create an order (Called by the frontend before opening checkout)
app.post('/api/create-order', async (req, res) => {
  try {
    const { amount, receipt_id } = req.body;

    const options = {
      amount: amount * 100, // Amount is in currency subunits (paise for INR)
      currency: "INR",
      receipt: receipt_id || `receipt_${Date.now()}`
    };

    const order = await razorpay.orders.create(options);
    res.json({ success: true, order });

  } catch (error) {
    console.error('Razorpay Error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Route to verify the payment signature (Called by frontend after payment success)
app.post('/api/verify-payment', (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  // Create expected signature using your secret key
  const body = razorpay_order_id + "|" + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'Ofu7cSI2BWp1nBBSuloOW3QS')
    .update(body.toString())
    .digest('hex');

  const isAuthentic = expectedSignature === razorpay_signature;

  if (isAuthentic) {
    // Payment is verified! Update your database order status here
    res.json({ success: true, message: "Payment verified successfully" });
  } else {
    res.status(400).json({ success: false, message: "Invalid Signature!" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Razorpay Backend Server running on port ${PORT}`);
});
