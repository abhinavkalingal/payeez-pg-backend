const express = require("express");
const { StandardCheckoutClient, Env, StandardCheckoutPayRequest } = require("pg-sdk-node");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// ================= SDK INITIALIZATION =================
const isProduction = process.env.PHONEPE_ENV === "PRODUCTION";
console.log(`🌍 Active Environment: ${isProduction ? "PRODUCTION" : "SANDBOX"}`);

const client = StandardCheckoutClient.getInstance(
  process.env.PHONEPE_CLIENT_ID,
  process.env.PHONEPE_CLIENT_SECRET,
  parseInt(process.env.PHONEPE_CLIENT_VERSION || "1"),
  isProduction ? Env.PRODUCTION : Env.SANDBOX
);

// ================= CREATE PAYMENT =================
app.post("/pay", async (req, res) => {
  try {
    const { amount, merchantTransactionId } = req.body;

    if (!amount || !merchantTransactionId) {
      return res.status(400).json({
        success: false,
        message: "amount and merchantTransactionId are required",
      });
    }

    console.log(`💸 Initiating payment for ID: ${merchantTransactionId}, Amount: ${amount}`);

    // Build the request using the SDK's builder
    const payRequest = StandardCheckoutPayRequest.builder()
      .merchantOrderId(merchantTransactionId)
      .amount(amount * 100) // Convert INR to Paisa
      .redirectUrl(process.env.CALLBACK_URL)
      .build();

    // 💡 FIX: These fields are mandatory for the PhonePe API but often missing in the SDK builder
    payRequest.merchantId = process.env.PHONEPE_MERCHANT_ID;
    payRequest.merchantUserId = `USER_${merchantTransactionId}`;

    const response = await client.pay(payRequest);

    console.log("DEBUG: PhonePe SDK Raw Response:", JSON.stringify(response, null, 2));

    // The SDK returns redirectUrl directly at the top level
    if (response && response.redirectUrl) {
      res.json({
        success: true,
        redirectUrl: response.redirectUrl,
        orderId: response.orderId
      });
    } else {
      console.error("❌ Redirect URL not found in response:", response);
      res.status(500).json({
        success: false,
        error: "Redirect URL missing from PhonePe response",
        details: response
      });
    }
  } catch (error) {
    console.error("❌ PhonePe SDK Exception:", error.message || error);
    if (error.data) console.error("   Full Error Data:", JSON.stringify(error.data, null, 2));
    
    res.status(error.status || 500).json({
      success: false,
      error: error.message || "Payment initiation failed",
      details: error.data || null
    });
  }
});

// ================= CALLBACK =================
app.post("/callback", async (req, res) => {
  try {
    console.log("📩 Callback received:", req.body);
    
    let merchantTransactionId = req.body.merchantTransactionId;
    
    // Decoded response if PhonePe sends base64
    if (!merchantTransactionId && req.body.response) {
      const decoded = Buffer.from(req.body.response, "base64").toString();
      const parsed = JSON.parse(decoded);
      merchantTransactionId = parsed.data.merchantTransactionId;
    }

    if (!merchantTransactionId) {
       return res.status(400).send("Invalid callback data");
    }

    // Verify status via SDK
    const statusResponse = await client.getOrderStatus(merchantTransactionId);

    console.log("✅ Payment status verified:", statusResponse.data);

    // TODO: Update your database (MongoDB/Firestore) based on statusResponse.data

    res.status(200).send("OK");
  } catch (error) {
    console.error("❌ Callback verification error:", error.message || error);
    res.status(500).send("ERROR");
  }
});

// ================= HEALTH CHECK =================
app.get("/", (req, res) => {
  res.send("🚀 PhonePe backend with official SDK running");
});

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
