// =============================================
// Transcation.js
// Fetches and displays user transaction history
// on the Profile page using the /api/transactions route
// Supports enriched transaction records
// =============================================

// Run when the page is fully loaded
document.addEventListener('DOMContentLoaded', loadTransactions);


// =============================================
// Main function: fetch and display transactions
// =============================================
async function loadTransactions() {
    const container = document.getElementById('transaction-container');

    // If the container doesn't exist, stop here
    if (!container) return;

    // Get the user ID from the HTML data attribute
    const userId = parseInt(container.getAttribute('data-user-id'), 10);

    try {
        // Fetch all transactions from the Flask API
        const response = await fetch('/api/transactions');

        if (!response.ok) {
            throw new Error('Failed to load transactions');
        }

        const data = await response.json();

        // Find this user's transaction record
        const userRecord = data.find(item => item.id === userId);
        const transactions = userRecord ? userRecord.transactions : [];

        // Display the transactions
        if (transactions.length > 0) {
            displayTransactions(container, transactions);
        } else {
            container.innerHTML = `
                <div class="empty-state">No transactions yet. Make a purchase to get started!</div>
            `;
        }

    } catch (error) {
        console.error('Error loading transactions:', error);
        container.innerHTML = `
            <div class="empty-state">Could not load transactions. Please try again.</div>
        `;
    }
}


// =============================================
// Build and render the transaction list HTML
// Supports both old and new enriched format
// =============================================
function displayTransactions(container, transactions) {
    let html = '<ul class="transaction-list">';

    transactions.forEach(tx => {
        // Skip empty transaction objects
        if (!tx || Object.keys(tx).length === 0) return;

        // Determine if the amount is positive or negative
        const amount = parseFloat(tx.amount || 0);
        const isNegative = amount < 0;
        const amountClass = isNegative ? 'negative' : '';
        const sign = amount > 0 ? '+' : '';

        // Determine transaction type (enriched or legacy)
        const txType = tx.type || (amount >= 0 ? 'Credit Added' : 'Purchase');
        const txId = tx.tx_id || '';
        const paymentMethod = tx.payment_method || '';
        const adminName = tx.admin || '';

        // Build date/time display
        let dateDisplay = '';
        if (tx.date && tx.time) {
            dateDisplay = `${tx.date} at ${tx.time}`;
        } else if (tx.date) {
            dateDisplay = tx.date;
        }

        // Choose badge color based on type
        let badgeClass = 'badge-default';
        if (txType === 'Credit Added') badgeClass = 'badge-credit';
        else if (txType === 'Wallet Payment') badgeClass = 'badge-wallet';
        else if (txType === 'Cash On Delivery') badgeClass = 'badge-cod';

        // Description fallback
        const description = tx.description || txType;

        html += `
            <li class="transaction-item">
                <div class="tx-main">
                    <div class="tx-left">
                        <span class="tx-badge ${badgeClass}">${txType}</span>
                        <div class="tx-desc">${description}</div>
                        <div class="tx-meta">
                            ${dateDisplay ? `<span>📅 ${dateDisplay}</span>` : ''}
                            ${paymentMethod ? `<span>💳 ${paymentMethod}</span>` : ''}
                            ${adminName ? `<span>👤 by ${adminName}</span>` : ''}
                            ${txId ? `<span class="tx-id">${txId}</span>` : ''}
                        </div>
                    </div>
                    <div class="transaction-amount ${amountClass}">
                        ${sign}$${Math.abs(amount).toFixed(2)}
                    </div>
                </div>
        `;

        // Show product details if available
        if (tx.products && tx.products.length > 0) {
            html += '<div class="tx-products">';
            tx.products.forEach(p => {
                html += `
                    <div class="tx-product-row">
                        <span class="tx-product-name">${p.title || 'Unknown'}</span>
                        <span class="tx-product-price">$${parseFloat(p.price || 0).toFixed(2)}</span>
                    </div>
                `;
            });
            html += '</div>';
        }

        html += '</li>';
    });

    html += '</ul>';
    container.innerHTML = html;
}
