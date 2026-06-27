// src/monerisClient.js
const axios = require('axios');

let cachedToken = null;
let tokenExpiry = null;

async function getAccessToken() {
    if (cachedToken && Date.now() < tokenExpiry) return cachedToken;

    // ✅ Temporary: log exact values being used
    console.log('--- Auth Debug ---');
    console.log('CLIENT_ID:', `"${process.env.MONERIS_CLIENT_ID}"`);
    console.log('CLIENT_SECRET length:', process.env.MONERIS_CLIENT_SECRET?.length);
    console.log('BASE_URL:', `"${process.env.MONERIS_BASE_URL}"`);
    console.log('------------------');

    const tokenUrl = 'https://api.sb.moneris.io/oauth2/token';

    const params = new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: process.env.MONERIS_CLIENT_ID,
        client_secret: process.env.MONERIS_CLIENT_SECRET,
        scope: 'payment.write',
    });

    const res = await axios.post(tokenUrl, params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    });

    cachedToken = res.data.access_token;
    tokenExpiry = Date.now() + (Number(res.data.expires_in) - 60) * 1000;
    console.log('✅ Token acquired');
    return cachedToken;
}

async function getMonerisClient() {
    const token = await getAccessToken();

    console.log('Base URL:', process.env.MONERIS_BASE_URL); // should NOT be undefined now

    return axios.create({
        baseURL: process.env.MONERIS_BASE_URL, // https://api.sb.moneris.io
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Api-Version': '2025-08-14',
            'X-Merchant-Id': process.env.MONERIS_MERCHANT_ID,
        },
    });
}

module.exports = { getMonerisClient };