export function formatBalance(
    value: number,
    currency: { id: string; symbol: string },
) {
    try {
        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency: currency.id,
            currencyDisplay: "narrowSymbol",
            maximumFractionDigits: 2,
        }).format(value);
    } catch {
        return `${currency.symbol}${value.toFixed(2)}`;
    }
}
