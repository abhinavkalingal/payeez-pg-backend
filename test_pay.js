const axios = require("axios");

async function testPay() {
  try {
    const response = await axios.post("http://localhost:3000/pay", {
      amount: 1,
      merchantTransactionId: "TXN_" + Date.now()
    });
    console.log("✅ Success:", response.data);
  } catch (error) {
    console.error("❌ Error:", error.response?.data || error.message);
  }
}

testPay();
