import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { useBalance } from "@/hooks/use-balance";
import { useCurrency } from "@/hooks/use-currency";
import PopupLayout from "@/layouts/popup-layout";
import { formatBalance } from "@/ledger/balance";
import { numberToAmount } from "@/ledger/bill";
import { useIntl } from "@/locale";
import { useLedgerStore } from "@/store/ledger";
import createConfirmProvider from "../confirm";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

function BalanceForm({ onCancel }: { onCancel?: () => void }) {
    const t = useIntl();
    const { baseCurrency } = useCurrency();
    const { balance, current, loading, stale } = useBalance();
    const amountId = useId();
    const [value, setValue] = useState("");
    const [initialized, setInitialized] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (initialized || loading) return;
        // 已有余额时等待 useBalance 算出当前值，避免输入框被初始化为空。
        if (balance && !stale && current === undefined) return;
        setValue(current !== undefined && !stale ? current.toFixed(2) : "");
        setInitialized(true);
    }, [balance, current, loading, stale, initialized]);

    const save = async () => {
        if (saving) return;
        const parsed = Number(value);
        if (value.trim() === "" || !Number.isFinite(parsed)) {
            toast.error(t("balance-invalid"));
            return;
        }
        setSaving(true);
        try {
            await useLedgerStore.getState().updateGlobalMeta((meta) => ({
                ...meta,
                balance: {
                    amount: numberToAmount(parsed),
                    updatedAt: Date.now(),
                    currency: baseCurrency.id,
                },
            }));
            toast.success(t("balance-saved"));
            onCancel?.();
        } catch {
            toast.error(t("balance-save-failed"));
        } finally {
            setSaving(false);
        }
    };

    const clear = async () => {
        if (saving) return;
        setSaving(true);
        try {
            await useLedgerStore.getState().updateGlobalMeta((meta) => {
                const next = { ...meta };
                delete next.balance;
                return next;
            });
            toast.success(t("balance-cleared"));
            onCancel?.();
        } catch {
            toast.error(t("balance-save-failed"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <PopupLayout
            title={t("balance-settings")}
            onBack={onCancel}
            className="h-full overflow-hidden"
        >
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
                <p className="text-sm leading-relaxed text-muted-foreground">
                    {t("balance-description")}
                </p>

                {balance && (
                    <div className="mt-4 rounded-xl bg-muted/60 px-3 py-3">
                        <div className="text-xs text-muted-foreground">
                            {t("balance-current")}
                        </div>
                        <div className="mt-1 text-2xl font-semibold">
                            {stale
                                ? t("balance-recalculate")
                                : loading && current === undefined
                                  ? "…"
                                  : current === undefined
                                    ? "--"
                                    : formatBalance(current, baseCurrency)}
                        </div>
                        {stale && (
                            <p className="mt-1 text-xs text-amber-600">
                                {t("balance-stale")}
                            </p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">
                            {t("balance-updated-at", {
                                time: new Date(
                                    balance.updatedAt,
                                ).toLocaleString(),
                            })}
                        </p>
                    </div>
                )}

                <div className="mt-4 flex flex-col gap-1 text-sm">
                    <label htmlFor={amountId}>{t("balance-current")}</label>
                    <Input
                        id={amountId}
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        autoComplete="off"
                        placeholder={t("balance-amount-placeholder")}
                        value={value}
                        onChange={(event) =>
                            setValue(event.currentTarget.value)
                        }
                    />
                    <p className="text-xs text-muted-foreground">
                        {t("balance-help")}
                    </p>
                </div>
            </div>

            <div className="flex shrink-0 justify-between gap-2 border-t px-4 py-3 sm:px-6">
                <div>
                    {balance && (
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void clear()}
                            disabled={saving}
                            className="text-muted-foreground"
                        >
                            {t("balance-clear")}
                        </Button>
                    )}
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onCancel}
                        className="min-w-20"
                    >
                        {t("cancel")}
                    </Button>
                    <Button
                        size="sm"
                        onClick={() => void save()}
                        disabled={saving}
                        className="min-w-20"
                    >
                        {t("save")}
                    </Button>
                </div>
            </div>
        </PopupLayout>
    );
}

const [BalanceSettingsProvider, showBalanceSettings] = createConfirmProvider(
    BalanceForm,
    {
        dialogTitle: "balance-settings",
        dialogModalClose: true,
        contentClassName:
            "h-full w-full max-h-full max-w-full rounded-none sm:rounded-md sm:max-h-[min(520px,calc(100vh-32px))] sm:w-[90vw] sm:max-w-[440px]",
    },
);

export default function BalanceSettingsItem() {
    const t = useIntl();
    return (
        <div className="balance-settings">
            <Button
                onClick={() => {
                    void showBalanceSettings().catch(() => {});
                }}
                variant="ghost"
                className="w-full py-4 rounded-none h-auto"
            >
                <div className="w-full px-4 flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <i className="icon-[mdi--wallet-outline] size-5"></i>
                        {t("balance-settings")}
                    </div>
                    <i className="icon-[mdi--chevron-right] size-5"></i>
                </div>
            </Button>
        </div>
    );
}

export { BalanceSettingsProvider, showBalanceSettings };
