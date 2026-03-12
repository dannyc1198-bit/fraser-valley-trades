/**
 * ============================================================
 * Fraser Valley Trades - Stripe Subscription Handler
 * ============================================================
 *
 * Express.js server for handling Stripe Checkout sessions and
 * subscription webhook events for the Fraser Valley Trades
 * contractor directory.
 *
 * SETUP:
 *   1. npm init -y
 *   2. npm install express stripe cors dotenv
 *   3. Copy .env.example to .env and fill in your Stripe keys
 *   4. node stripe-handler.js
 *
 * STRIPE DASHBOARD SETUP:
 *   1. Create 3 Products in Stripe (Basic, Pro, Featured)
 *   2. For each product, create 2 Prices (monthly + annual)
 *   3. Copy the price IDs into the PRICE_IDS config below
 *   4. Set up the webhook endpoint in Stripe Dashboard:
 *      URL: https://yourdomain.com/api/webhooks/stripe
 *      Events: customer.subscription.created,
 *              customer.subscription.updated,
 *              customer.subscription.deleted,
 *              checkout.session.completed
 *
 * ============================================================
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

// =========================================================
// CONFIGURATION
// =========================================================

/**
 * TODO: Add your Stripe secret key to a .env file:
 *   STRIPE_SECRET_KEY=sk_test_YOUR_SECRET_KEY_HERE
 *   STRIPE_WEBHOOK_SECRET=whsec_YOUR_WEBHOOK_SECRET_HERE
 *   CLIENT_URL=http://localhost:3000
 */
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_YOUR_SECRET_KEY_HERE';
const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET || 'whsec_YOUR_WEBHOOK_SECRET_HERE';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';
const PORT = process.env.PORT || 4000;

// Initialize Stripe with the secret key
const stripe = require('stripe')(STRIPE_SECRET_KEY);

/**
 * Stripe Price IDs for each tier and billing period.
 *
 * TODO: Replace these with your actual Stripe Price IDs from the dashboard.
 * Create Products and Prices in Stripe Dashboard > Products, then copy
 * the price_xxx IDs here.
 *
 * Pricing:
 *   Basic    - $99/mo  or $79/mo  (billed annually at $948)
 *   Pro      - $199/mo or $159/mo (billed annually at $1,908)
 *   Featured - $299/mo or $239/mo (billed annually at $2,868)
 */
const PRICE_IDS = {
    basic: {
        monthly: 'price_REPLACE_WITH_BASIC_MONTHLY_PRICE_ID',
        annual: 'price_REPLACE_WITH_BASIC_ANNUAL_PRICE_ID',
    },
    pro: {
        monthly: 'price_REPLACE_WITH_PRO_MONTHLY_PRICE_ID',
        annual: 'price_REPLACE_WITH_PRO_ANNUAL_PRICE_ID',
    },
    featured: {
        monthly: 'price_REPLACE_WITH_FEATURED_MONTHLY_PRICE_ID',
        annual: 'price_REPLACE_WITH_FEATURED_ANNUAL_PRICE_ID',
    },
};

/**
 * Product metadata mapping. Associates tier names with Stripe
 * product details for reference in webhook handlers.
 */
const TIER_METADATA = {
    basic: {
        name: 'Basic Plan',
        leadLimit: 5,
        features: ['directory_listing', 'profile_page', 'review_collection', 'email_support'],
    },
    pro: {
        name: 'Pro Plan',
        leadLimit: -1, // unlimited
        features: [
            'directory_listing', 'profile_page', 'review_collection',
            'priority_placement', 'featured_badge', 'phone_support',
            'email_support', 'performance_report',
        ],
    },
    featured: {
        name: 'Featured Plan',
        leadLimit: -1, // unlimited
        features: [
            'directory_listing', 'profile_page', 'review_collection',
            'priority_placement', 'featured_badge', 'phone_support',
            'email_support', 'performance_report', 'homepage_featured',
            'gold_banner', 'dedicated_manager', 'lead_priority',
            'social_promotion', 'custom_branding',
        ],
    },
};


// =========================================================
// MIDDLEWARE
// =========================================================

// CORS - allow requests from the frontend
app.use(cors({
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type'],
}));

// IMPORTANT: The webhook route must use raw body parsing (not JSON).
// Express JSON parsing is applied to all other routes below.
app.use('/api/webhooks/stripe', express.raw({ type: 'application/json' }));

// JSON parsing for all other routes
app.use(express.json());


// =========================================================
// ROUTES
// =========================================================

/**
 * POST /api/create-checkout-session
 *
 * Creates a Stripe Checkout session for the specified tier and
 * billing period. The frontend redirects the user to Stripe's
 * hosted checkout page using the returned session ID.
 *
 * Request body:
 *   {
 *     "tier": "basic" | "pro" | "featured",
 *     "billingPeriod": "monthly" | "annual"
 *   }
 *
 * Response:
 *   {
 *     "id": "cs_test_...",
 *     "url": "https://checkout.stripe.com/..."
 *   }
 */
app.post('/api/create-checkout-session', async (req, res) => {
    try {
        const { tier, billingPeriod } = req.body;

        // Validate inputs
        if (!tier || !['basic', 'pro', 'featured'].includes(tier)) {
            return res.status(400).json({
                error: 'Invalid tier. Must be "basic", "pro", or "featured".',
            });
        }

        if (!billingPeriod || !['monthly', 'annual'].includes(billingPeriod)) {
            return res.status(400).json({
                error: 'Invalid billing period. Must be "monthly" or "annual".',
            });
        }

        // Look up the Stripe Price ID for this tier + billing period
        const priceId = PRICE_IDS[tier][billingPeriod];

        if (!priceId || priceId.includes('REPLACE')) {
            return res.status(500).json({
                error: 'Stripe Price IDs have not been configured. Please set up products in your Stripe Dashboard.',
            });
        }

        // Create the Stripe Checkout Session
        const session = await stripe.checkout.sessions.create({
            mode: 'subscription',
            payment_method_types: ['card'],
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            // 14-day free trial
            subscription_data: {
                trial_period_days: 14,
                metadata: {
                    tier: tier,
                    billingPeriod: billingPeriod,
                },
            },
            // Collect business information during checkout
            custom_fields: [
                {
                    key: 'business_name',
                    label: { type: 'custom', custom: 'Business Name' },
                    type: 'text',
                },
                {
                    key: 'trade_type',
                    label: { type: 'custom', custom: 'Primary Trade (e.g., Plumber, Electrician)' },
                    type: 'text',
                },
            ],
            // Where to send the user after checkout
            success_url: `${CLIENT_URL}/signup-success.html?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${CLIENT_URL}/pricing.html`,
            // Allow promotion codes (for partnership discounts, etc.)
            allow_promotion_codes: true,
            // Collect billing address for invoices
            billing_address_collection: 'required',
            // Store tier info in session metadata
            metadata: {
                tier: tier,
                billingPeriod: billingPeriod,
                source: 'pricing_page',
            },
        });

        // Return session ID and URL to the frontend
        res.json({
            id: session.id,
            url: session.url,
        });

    } catch (error) {
        console.error('Error creating checkout session:', error);
        res.status(500).json({
            error: 'Failed to create checkout session. Please try again.',
        });
    }
});


/**
 * POST /api/webhooks/stripe
 *
 * Stripe webhook handler. Receives and processes subscription
 * lifecycle events. This is where you update your database,
 * send confirmation emails, provision/deprovision access, etc.
 *
 * Handled events:
 *   - checkout.session.completed    -> New subscriber, provision access
 *   - customer.subscription.created -> Subscription activated
 *   - customer.subscription.updated -> Plan change, trial end, etc.
 *   - customer.subscription.deleted -> Cancellation, deprovision access
 *   - invoice.payment_succeeded     -> Recurring payment successful
 *   - invoice.payment_failed        -> Payment failed, notify user
 */
app.post('/api/webhooks/stripe', async (req, res) => {
    const sig = req.headers['stripe-signature'];

    let event;

    try {
        // Verify the webhook signature to ensure the event came from Stripe
        event = stripe.webhooks.constructEvent(req.body, sig, STRIPE_WEBHOOK_SECRET);
    } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).json({ error: `Webhook Error: ${err.message}` });
    }

    // Log the event for debugging
    console.log(`[Stripe Webhook] Received event: ${event.type} (${event.id})`);

    try {
        switch (event.type) {

            // ==============================================
            // CHECKOUT COMPLETED - New customer signed up
            // ==============================================
            case 'checkout.session.completed': {
                const session = event.data.object;
                const customerId = session.customer;
                const subscriptionId = session.subscription;
                const customerEmail = session.customer_email || session.customer_details?.email;
                const tier = session.metadata?.tier;
                const billingPeriod = session.metadata?.billingPeriod;

                console.log(`[Checkout Complete] Customer: ${customerEmail}, Tier: ${tier}, Billing: ${billingPeriod}`);

                // TODO: Create the contractor record in your database
                // await db.contractors.create({
                //     stripeCustomerId: customerId,
                //     stripeSubscriptionId: subscriptionId,
                //     email: customerEmail,
                //     tier: tier,
                //     billingPeriod: billingPeriod,
                //     status: 'trialing',
                //     trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
                //     features: TIER_METADATA[tier].features,
                //     leadLimit: TIER_METADATA[tier].leadLimit,
                // });

                // TODO: Send welcome email with onboarding instructions
                // await sendWelcomeEmail(customerEmail, tier);

                // TODO: Create the contractor's profile page
                // await createContractorProfile(customerId, tier);

                break;
            }

            // ==============================================
            // SUBSCRIPTION CREATED
            // ==============================================
            case 'customer.subscription.created': {
                const subscription = event.data.object;
                const customerId = subscription.customer;
                const status = subscription.status; // 'trialing', 'active', etc.
                const tier = subscription.metadata?.tier;

                console.log(`[Subscription Created] Customer: ${customerId}, Status: ${status}, Tier: ${tier}`);

                // TODO: Update contractor status in your database
                // await db.contractors.update({
                //     where: { stripeCustomerId: customerId },
                //     data: {
                //         subscriptionStatus: status,
                //         currentPeriodEnd: new Date(subscription.current_period_end * 1000),
                //     },
                // });

                break;
            }

            // ==============================================
            // SUBSCRIPTION UPDATED - Plan change, renewal, trial end
            // ==============================================
            case 'customer.subscription.updated': {
                const subscription = event.data.object;
                const customerId = subscription.customer;
                const status = subscription.status;
                const tier = subscription.metadata?.tier;
                const cancelAtPeriodEnd = subscription.cancel_at_period_end;

                console.log(`[Subscription Updated] Customer: ${customerId}, Status: ${status}, Tier: ${tier}, Canceling: ${cancelAtPeriodEnd}`);

                // TODO: Handle plan upgrades/downgrades
                // const previousTier = subscription.metadata?.previous_tier;
                // if (previousTier && previousTier !== tier) {
                //     await handlePlanChange(customerId, previousTier, tier);
                // }

                // TODO: Update contractor record
                // await db.contractors.update({
                //     where: { stripeCustomerId: customerId },
                //     data: {
                //         tier: tier,
                //         subscriptionStatus: status,
                //         features: TIER_METADATA[tier].features,
                //         leadLimit: TIER_METADATA[tier].leadLimit,
                //         cancelAtPeriodEnd: cancelAtPeriodEnd,
                //         currentPeriodEnd: new Date(subscription.current_period_end * 1000),
                //     },
                // });

                // Handle trial ending -> active
                if (status === 'active' && subscription.trial_end) {
                    const trialEndDate = new Date(subscription.trial_end * 1000);
                    const now = new Date();
                    if (trialEndDate <= now) {
                        console.log(`[Trial Ended] Customer ${customerId} is now on a paid subscription.`);
                        // TODO: Send "trial ended, now paying" confirmation email
                        // await sendTrialEndedEmail(customerId);
                    }
                }

                break;
            }

            // ==============================================
            // SUBSCRIPTION DELETED - Cancelled or expired
            // ==============================================
            case 'customer.subscription.deleted': {
                const subscription = event.data.object;
                const customerId = subscription.customer;
                const tier = subscription.metadata?.tier;

                console.log(`[Subscription Cancelled] Customer: ${customerId}, Former Tier: ${tier}`);

                // TODO: Deprovision access - remove from directory or downgrade to free
                // await db.contractors.update({
                //     where: { stripeCustomerId: customerId },
                //     data: {
                //         tier: 'none',
                //         subscriptionStatus: 'cancelled',
                //         features: [],
                //         leadLimit: 0,
                //         isListed: false,
                //     },
                // });

                // TODO: Send cancellation confirmation email
                // await sendCancellationEmail(customerId, tier);

                // TODO: Optionally send a win-back email after 7 days
                // await scheduleWinbackEmail(customerId, 7);

                break;
            }

            // ==============================================
            // INVOICE PAYMENT SUCCEEDED - Recurring payment
            // ==============================================
            case 'invoice.payment_succeeded': {
                const invoice = event.data.object;
                const customerId = invoice.customer;
                const amountPaid = invoice.amount_paid / 100; // Convert from cents to dollars

                console.log(`[Payment Succeeded] Customer: ${customerId}, Amount: $${amountPaid}`);

                // TODO: Record payment in your database
                // await db.payments.create({
                //     stripeCustomerId: customerId,
                //     amount: amountPaid,
                //     currency: invoice.currency,
                //     invoiceId: invoice.id,
                //     paidAt: new Date(),
                // });

                // TODO: Send payment receipt email
                // await sendPaymentReceiptEmail(customerId, amountPaid, invoice.hosted_invoice_url);

                break;
            }

            // ==============================================
            // INVOICE PAYMENT FAILED - Payment issue
            // ==============================================
            case 'invoice.payment_failed': {
                const invoice = event.data.object;
                const customerId = invoice.customer;
                const attemptCount = invoice.attempt_count;

                console.log(`[Payment Failed] Customer: ${customerId}, Attempt: ${attemptCount}`);

                // TODO: Notify the contractor about the failed payment
                // await sendPaymentFailedEmail(customerId, attemptCount);

                // TODO: After multiple failures, consider suspending the listing
                // if (attemptCount >= 3) {
                //     await db.contractors.update({
                //         where: { stripeCustomerId: customerId },
                //         data: { isListed: false, subscriptionStatus: 'past_due' },
                //     });
                // }

                break;
            }

            default:
                console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
        }

        // Acknowledge receipt of the event
        res.json({ received: true });

    } catch (error) {
        console.error(`[Stripe Webhook] Error processing ${event.type}:`, error);
        // Return 200 to prevent Stripe from retrying (log the error for investigation)
        res.json({ received: true, error: error.message });
    }
});


/**
 * GET /api/subscription-status/:customerId
 *
 * Returns the current subscription status for a customer.
 * Useful for the contractor dashboard to show plan details.
 */
app.get('/api/subscription-status/:customerId', async (req, res) => {
    try {
        const { customerId } = req.params;

        // Fetch customer's subscriptions from Stripe
        const subscriptions = await stripe.subscriptions.list({
            customer: customerId,
            status: 'all',
            limit: 1,
        });

        if (subscriptions.data.length === 0) {
            return res.json({
                status: 'none',
                tier: null,
                message: 'No active subscription found.',
            });
        }

        const subscription = subscriptions.data[0];

        res.json({
            status: subscription.status,
            tier: subscription.metadata?.tier || 'unknown',
            billingPeriod: subscription.metadata?.billingPeriod || 'monthly',
            currentPeriodEnd: new Date(subscription.current_period_end * 1000),
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
            trialEnd: subscription.trial_end
                ? new Date(subscription.trial_end * 1000)
                : null,
        });

    } catch (error) {
        console.error('Error fetching subscription status:', error);
        res.status(500).json({ error: 'Failed to fetch subscription status.' });
    }
});


/**
 * POST /api/create-customer-portal-session
 *
 * Creates a Stripe Customer Portal session so contractors can
 * manage their subscription (upgrade, downgrade, cancel, update
 * payment method) without leaving the site.
 */
app.post('/api/create-customer-portal-session', async (req, res) => {
    try {
        const { customerId } = req.body;

        if (!customerId) {
            return res.status(400).json({ error: 'Customer ID is required.' });
        }

        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: `${CLIENT_URL}/dashboard.html`,
        });

        res.json({ url: session.url });

    } catch (error) {
        console.error('Error creating portal session:', error);
        res.status(500).json({ error: 'Failed to create portal session.' });
    }
});


// =========================================================
// HEALTH CHECK
// =========================================================
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        service: 'Fraser Valley Trades - Stripe Handler',
        timestamp: new Date().toISOString(),
        stripe_configured: !STRIPE_SECRET_KEY.includes('YOUR_SECRET_KEY'),
    });
});


// =========================================================
// START SERVER
// =========================================================
app.listen(PORT, () => {
    console.log('');
    console.log('============================================================');
    console.log('  Fraser Valley Trades - Stripe Handler');
    console.log('============================================================');
    console.log(`  Server running on http://localhost:${PORT}`);
    console.log(`  Client URL: ${CLIENT_URL}`);
    console.log(`  Stripe configured: ${!STRIPE_SECRET_KEY.includes('YOUR_SECRET_KEY')}`);
    console.log('');
    console.log('  Endpoints:');
    console.log(`    POST /api/create-checkout-session`);
    console.log(`    POST /api/webhooks/stripe`);
    console.log(`    GET  /api/subscription-status/:customerId`);
    console.log(`    POST /api/create-customer-portal-session`);
    console.log(`    GET  /api/health`);
    console.log('============================================================');
    console.log('');

    if (STRIPE_SECRET_KEY.includes('YOUR_SECRET_KEY')) {
        console.warn('  WARNING: Stripe secret key is not configured!');
        console.warn('  Create a .env file with your STRIPE_SECRET_KEY');
        console.warn('');
    }
});


module.exports = app;
