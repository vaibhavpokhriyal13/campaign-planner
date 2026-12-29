export const count = (number) => number.toLocaleString("en-US");

// Whole dollars without cents, anything else with two digits: $4,000 and $8.50.
export const dollars = (amount) => `$${amount.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}`;
