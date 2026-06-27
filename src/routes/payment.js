// src/routes/payment.js
const express = require('express');
const router = express.Router();
const { createPayment, interpretResponse } = require('../paymentService');

router.post('/pay', async (req, res) => {
    const { amountInCents, currency, cardNumber, expiryMonth, expiryYear, cvd, orderId } = req.body;

    // ✅ Updated validation
    if (!amountInCents || !cardNumber || !expiryMonth || !expiryYear || !cvd || !orderId) {
        return res.status(400).json({
            success: false,
            error: 'Missing required fields: amountInCents, cardNumber, expiryMonth, expiryYear, cvd, orderId',
        });
    }

    try {
        const result = await createPayment({
            amountInCents,
            currency,
            cardNumber,
            expiryMonth,   // ✅
            expiryYear,    // ✅
            cvd,
            orderId,
        });

        const interpretation = interpretResponse(result);

        return res.status(201).json({
            success: interpretation.approved,
            message: interpretation.message,
            paymentStatus: result.paymentStatus,
            transactionDetails: result.transactionDetails,
        });

    } catch (err) {
        console.error('=== MONERIS ERROR ===');
        console.error('Status:', err.response?.status);
        console.error('URL called:', err.config?.url);
        console.error('Base URL:', err.config?.baseURL);
        console.error('Full URL:', err.config?.baseURL + err.config?.url);
        console.error('Response body:', JSON.stringify(err.response?.data, null, 2));
        console.error('====================');

        const status = err.response?.status || 500;
        const errorBody = err.response?.data;

        return res.status(status).json({
            success: false,
            error: errorBody?.title || err.message,
            details: errorBody?.errors || [],
            debugInfo: {
                urlCalled: (err.config?.baseURL || '') + (err.config?.url || ''),
                httpStatus: err.response?.status,
                rawError: err.response?.data,
            },
        });
    }
});

module.exports = router;