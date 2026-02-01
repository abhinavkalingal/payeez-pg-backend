const { StandardCheckoutClient, Env, StandardCheckoutPayRequest } = require("pg-sdk-node");
const dotenv = require("dotenv");
dotenv.config();

async function testSDK() {
  const client = StandardCheckoutClient.getInstance(
    process.env.PHONEPE_CLIENT_ID,
    process.env.PHONEPE_CLIENT_SECRET,
    parseInt(process.env.PHONEPE_CLIENT_VERSION || "1"),
    Env.SANDBOX
  );

  const txnId = "T" + Date.now();
  const payRequest = StandardCheckoutPayRequest.builder()
    .merchantOrderId(txnId)
    .amount(100)
    .redirectUrl(process.env.CALLBACK_URL)
    .build();

  // Try adding merchantId if SDK missed it
  payRequest.merchantId = process.env.PHONEPE_MERCHANT_ID;
  payRequest.merchantUserId = "U123456";

  try {
    console.log("Requesting payment...");
    const response = await client.pay(payRequest);
    console.log("✅ Success:", response);
  } catch (error) {
    console.error("❌ Error caught:");
    console.log("Message:", error.message);
    console.log("Status:", error.status);
    console.log("Data:", error.data);
  }
}

testSDK();
