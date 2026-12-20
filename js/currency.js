/* =================================
   NEXUS — CURRENCY HELPERS
   Display-only: changes the symbol and number format.
   Stored amounts are never converted.
================================= */

const CURRENCY_LOCALES = {
    INR: "en-IN",
    USD: "en-US",
    EUR: "en-IE",
    GBP: "en-GB"
};

// Reads the saved choice (same key used by Settings). Falls back to INR.
function getCurrency() {
    try {
        const saved = JSON.parse(
            localStorage.getItem("nexus-preferences") || "{}"
        );

        return CURRENCY_LOCALES[saved.currency] ? saved.currency : "INR";
    } catch {
        return "INR";
    }
}

// formatCurrency(1250.5) -> "₹1,250.5" / "$1,250.5" / "€1,250.5" / "£1,250.5"
function formatCurrency(amount) {
    const currency = getCurrency();
    const value = Number(amount);

    return new Intl.NumberFormat(CURRENCY_LOCALES[currency], {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
    }).format(Number.isFinite(value) ? value : 0);
}

// getCurrencySymbol() -> "₹" / "$" / "€" / "£"
function getCurrencySymbol() {
    const currency = getCurrency();

    const parts = new Intl.NumberFormat(CURRENCY_LOCALES[currency], {
        style: "currency",
        currency
    }).formatToParts(0);

    return parts.find(part => part.type === "currency")?.value || "₹";
}

// Updates every <span class="currency-symbol"> in the page
// (form labels like "Amount (₹)").
function applyCurrencyLabels() {
    const symbol = getCurrencySymbol();

    document.querySelectorAll(".currency-symbol").forEach(element => {
        element.textContent = symbol;
    });
}
