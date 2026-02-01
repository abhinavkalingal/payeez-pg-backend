const axios = require("axios");
const dotenv = require("dotenv");
dotenv.config();

async function testAuth() {
  const config = {
    clientId: process.env.PHONEPE_CLIENT_ID,
    clientSecret: process.env.PHONEPE_CLIENT_SECRET,
    clientVersion: process.env.PHONEPE_CLIENT_VERSION || "1",
    authUrl: process.env.PHONEPE_AUTH_URL,
  };

  console.log("Testing Auth with config:", {
    authUrl: config.authUrl,
    clientId: config.clientId,
    clientVersion: config.clientVersion
  });

  const params = new URLSearchParams();
  params.append("client_id", config.clientId);
  params.append("client_secret", config.clientSecret);
  params.append("client_version", config.clientVersion);
  params.append("grant_type", "client_credentials");

  try {
    const response = await axios.post(config.authUrl, params, {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    });
    console.log("✅ Success:", response.data);
  } catch (error) {
    console.error("❌ Error:", error.response?.data || error.message);
    if (error.response) {
        console.error("Status:", error.response.status);
    }
  }
}

testAuth();
