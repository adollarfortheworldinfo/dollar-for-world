const express = require('express');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('.'));

// Create payment intent endpoint
app.post('/create-payment-intent', async (req, res) => {
    try {
        const { name, email, charity, amount } = req.body;
        
        // Validate required fields
        if (!name || !email || !charity || !amount) {
            return res.status(400).json({ 
                error: 'Missing required fields: name, email, charity, amount' 
            });
        }
        
        // Validate amount (should be $1.00 = 100 cents)
        if (amount !== 100) {
            return res.status(400).json({ 
                error: 'Invalid amount. Only $1.00 donations are accepted.' 
            });
        }
        
        // Create payment intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: amount,
            currency: 'usd',
            metadata: {
                donor_name: name,
                donor_email: email,
                charity: charity,
                donation_type: 'dollar_for_world'
            },
            description: `$1 donation to ${charity} via A Dollar for the World`,
            automatic_payment_methods: {
                enabled: true,
            },
        });
        
        res.json({
            clientSecret: paymentIntent.client_secret,
            paymentIntentId: paymentIntent.id
        });
        
    } catch (error) {
        console.error('Error creating payment intent:', error);
        res.status(500).json({ 
            error: 'Failed to create payment intent',
            details: error.message 
        });
    }
});

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development'
    });
});

// Serve the main page
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/index.html');
});

// Error handling middleware
app.use((error, req, res, next) => {
    console.error('Server error:', error);
    res.status(500).json({ 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
    console.log(`🚀 A Dollar for the World server running on port ${PORT}`);
    console.log(`📱 Local: http://localhost:${PORT}`);
    console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`💳 Stripe Mode: ${process.env.STRIPE_SECRET_KEY ? 'Configured' : 'Not configured'}`);
});
