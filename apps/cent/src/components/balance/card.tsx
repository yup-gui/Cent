import { useBalance } from "@/hooks/use-balance";
import { useCurrency } from "@/hooks/use-currency";
import { formatBalance } from "@/ledger/balance";
import { useIntl } from "@/locale";
import { showBalanceSettings } from "../settings/balance";

/**
 * 首页常驻余额卡片。点击后打开设置，可输入/校准当前余额。
 */
export default function BalanceCard() {
    const t = useIntl();
    const { baseCurrency } = useCurrency();
    const { balance, current, loading, stale } = useBalance();

    const openSettings = () => {
        void showBalanceSettings().catch(() => {});
    };

    let value: string;
    if (!balance) {
        value = t("balance-not-set");
    } else if (stale) {
        value = t("balance-recalculate");
    } else if (loading && current === undefined) {
        value = "…";
    } else if (current === undefined) {
        value = "--";
    } else {
        value = formatBalance(current, baseCurrency);
    }

    return (
        <button
            type="button"
            onClick={openSettings}
            className="w-full rounded-lg border bg-background px-4 py-2.5 text-left transition-colors hover:bg-accent/40"
            aria-label={t("balance-settings")}
        >
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <i
                        aria-hidden="true"
                        className="icon-[mdi--wallet-outline] size-5 shrink-0 text-muted-foreground"
                    />
                    <div className="min-w-0">
                        <div className="text-xs opacity-60">{t("balance")}</div>
                        <div className="truncate text-lg font-semibold">
                            {value}
                        </div>
                    </div>
                </div>
                <i
                    aria-hidden="true"
                    className="icon-[mdi--chevron-right] size-5 shrink-0 opacity-50"
                />
            </div>
        </button>
    );
}
