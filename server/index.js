require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Configuration, PlaidApi, PlaidEnvironments, Products, CountryCode } = require('plaid');

const app = express();
app.use(cors());
app.use(express.json());

// In-memory token storage (replace with a database in production)
const accessTokens = [];

// 'development' was decommissioned June 2024 — map it to 'production' (Limited Production)
const plaidEnv = process.env.PLAID_ENV === 'development' ? 'production' : (process.env.PLAID_ENV || 'sandbox')

const plaidConfig = new Configuration({
  basePath: PlaidEnvironments[plaidEnv],
  baseOptions: {
    headers: {
      'PLAID-CLIENT-ID': process.env.PLAID_CLIENT_ID,
      'PLAID-SECRET': process.env.PLAID_SECRET,
    },
  },
});

const plaidClient = new PlaidApi(plaidConfig);

// POST /api/create_link_token
app.post('/api/create_link_token', async (req, res) => {
  try {
    const response = await plaidClient.linkTokenCreate({
      user: { client_user_id: 'user-dev-001' },
      client_name: 'Financial Dashboard',
      products: [Products.Transactions, Products.Investments, Products.Liabilities],
      country_codes: [CountryCode.Us],
      language: 'en',
    });
    res.json({ link_token: response.data.link_token });
  } catch (err) {
    console.error('create_link_token error:', err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

// POST /api/exchange_public_token
app.post('/api/exchange_public_token', async (req, res) => {
  try {
    const { public_token } = req.body;
    const response = await plaidClient.itemPublicTokenExchange({ public_token });
    const accessToken = response.data.access_token;
    const itemId = response.data.item_id;
    accessTokens.push({ accessToken, itemId });
    console.log(`Stored access token for item: ${itemId}`);
    res.json({ success: true, item_id: itemId });
  } catch (err) {
    console.error('exchange_public_token error:', err.response?.data || err.message);
    res.status(500).json({ error: err.response?.data || err.message });
  }
});

// GET /api/accounts — aggregate all accounts across all tokens
app.get('/api/accounts', async (req, res) => {
  try {
    const allAccounts = [];
    for (const { accessToken, itemId } of accessTokens) {
      try {
        const response = await plaidClient.accountsGet({ access_token: accessToken });
        const accounts = response.data.accounts.map(a => ({ ...a, item_id: itemId }));
        allAccounts.push(...accounts);
      } catch (err) {
        console.error(`accounts error for item ${itemId}:`, err.response?.data || err.message);
      }
    }
    res.json({ accounts: allAccounts });
  } catch (err) {
    console.error('accounts error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/transactions — 90-day window across all tokens
app.get('/api/transactions', async (req, res) => {
  try {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const allTransactions = [];

    for (const { accessToken, itemId } of accessTokens) {
      try {
        let offset = 0;
        let total = Infinity;
        while (offset < total) {
          const response = await plaidClient.transactionsGet({
            access_token: accessToken,
            start_date: startDate,
            end_date: endDate,
            options: { count: 500, offset },
          });
          const { transactions, total_transactions } = response.data;
          total = total_transactions;
          const mapped = transactions.map(t => ({ ...t, item_id: itemId }));
          allTransactions.push(...mapped);
          offset += transactions.length;
          if (transactions.length === 0) break;
        }
      } catch (err) {
        console.error(`transactions error for item ${itemId}:`, err.response?.data || err.message);
      }
    }

    res.json({ transactions: allTransactions });
  } catch (err) {
    console.error('transactions error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/investments — holdings + securities across all tokens
app.get('/api/investments', async (req, res) => {
  try {
    const allHoldings = [];
    const allSecurities = [];

    for (const { accessToken, itemId } of accessTokens) {
      try {
        const response = await plaidClient.investmentsHoldingsGet({ access_token: accessToken });
        const holdings = response.data.holdings.map(h => ({ ...h, item_id: itemId }));
        allHoldings.push(...holdings);
        allSecurities.push(...response.data.securities);
      } catch (err) {
        // Skip tokens that don't have investment products linked
        if (err.response?.data?.error_code !== 'PRODUCT_NOT_READY' &&
            err.response?.data?.error_code !== 'ITEM_PRODUCT_NOT_SUPPORTED') {
          console.error(`investments error for item ${itemId}:`, err.response?.data || err.message);
        }
      }
    }

    // Deduplicate securities by security_id
    const securityMap = new Map();
    for (const s of allSecurities) securityMap.set(s.security_id, s);

    res.json({ holdings: allHoldings, securities: Array.from(securityMap.values()) });
  } catch (err) {
    console.error('investments error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/liabilities — credit, mortgage, student loan data
app.get('/api/liabilities', async (req, res) => {
  try {
    const allLiabilities = { credit: [], mortgage: [], student: [] };

    for (const { accessToken, itemId } of accessTokens) {
      try {
        const response = await plaidClient.liabilitiesGet({ access_token: accessToken });
        const { liabilities } = response.data;
        if (liabilities.credit) allLiabilities.credit.push(...liabilities.credit);
        if (liabilities.mortgage) allLiabilities.mortgage.push(...liabilities.mortgage);
        if (liabilities.student) allLiabilities.student.push(...liabilities.student);
      } catch (err) {
        if (err.response?.data?.error_code !== 'PRODUCT_NOT_READY' &&
            err.response?.data?.error_code !== 'ITEM_PRODUCT_NOT_SUPPORTED') {
          console.error(`liabilities error for item ${itemId}:`, err.response?.data || err.message);
        }
      }
    }

    res.json({ liabilities: allLiabilities });
  } catch (err) {
    console.error('liabilities error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Financial Dashboard server running on http://localhost:${PORT}`);
  console.log(`Plaid environment: ${process.env.PLAID_ENV || 'sandbox'}`);
});
