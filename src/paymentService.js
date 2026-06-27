// src/paymentService.js
const { v4: uuidv4 } = require('uuid');
const { getMonerisClient } = require('./monerisClient');

async function createPayment({ amountInCents, currency = 'CAD', cardNumber, expiryMonth, expiryYear, cvd, orderId }) {
    const client = await getMonerisClient();

    const payload = {
        idempotencyKey: uuidv4(),
        orderId: orderId,
        amount: {
            amount: parseInt(amountInCents),
            currency: currency,
        },
        paymentMethod: {
            paymentMethodSource: 'CARD',
            card: {
                cardNumber: cardNumber,
                expiryMonth: parseInt(expiryMonth),       // ✅ convert to integer
                expiryYear: parseInt(expiryYear),         // ✅ convert to integer
                cardSecurityCode: cvd,
            },
        },
        ecommerceIndicator: 'SSL_MERCHANT',
        automaticCapture: true,
        dynamicDescriptor: 'MyStore',
    };

    console.log('Sending payload:', JSON.stringify(payload, null, 2));

    const response = await client.post('/payments', payload);
    return response.data;
}

function interpretResponse(data) {
    switch (data.paymentStatus) {
        case 'SUCCEEDED':
            return { approved: true, message: 'Payment successful' };
        case 'AUTHORIZED':
            return { approved: true, message: 'Pre-auth successful' };
        case 'DECLINED_RETRY':
            return { approved: false, message: 'Declined — please retry', retry: true };
        case 'DECLINED':
            return { approved: false, message: `Declined: ${data.transactionDetails?.message}` };
        case 'CANCELED':
            return { approved: false, message: 'Payment cancelled' };
        default:
            return { approved: false, message: 'Unknown status' };
    }
}

module.exports = { createPayment, interpretResponse };