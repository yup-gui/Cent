import { useEffect, useState } from "react";
import { DefaultCurrencyId } from "@/api/currency/currencies";
import { StorageDeferredAPI } from "@/api/storage";
import { amountToNumber } from "@/ledger/bill";
import { useBookStore } from "@/store/book";
import { useLedgerStore } from "@/store/ledger";

type BalanceState = {
    current?: number;
    loading: boolean;
};

/**
 * 余额 = 用户设置的基准余额 + 基准时间之后的收入 - 基准时间之后的支出。
 * 基准时间之前的账单不参与计算，避免把历史账重复扣到“当前余额”上。
 */
export function useBalance() {
    const bookId = useBookStore((state) => state.currentBookId);
    const balance = useLedgerStore((state) => state.infos?.meta.balance);
    const baseCurrencyId = useLedgerStore(
        (state) => state.infos?.meta.baseCurrency ?? DefaultCurrencyId,
    );
    // bills 的引用变化代表账单被新增、编辑或删除，需要重新计算。
    const billRevision = useLedgerStore((state) => state.bills);
    const stale = Boolean(
        balance?.currency && balance.currency !== baseCurrencyId,
    );

    const [state, setState] = useState<BalanceState>({ loading: false });

    useEffect(() => {
        // 账单新增/编辑/删除后需要重新拉取；billRevision 仅作为触发依赖。
        void billRevision;
        if (!bookId || !balance || stale) {
            setState({ current: undefined, loading: false });
            return;
        }

        let active = true;
        setState((prev) => ({ ...prev, loading: true }));

        void StorageDeferredAPI.filter(bookId, {
            start: balance.updatedAt,
            end: Date.now(),
        })
            .then((bills) => {
                if (!active) return;
                const delta = bills.reduce(
                    (total, bill) =>
                        total +
                        (bill.type === "income" ? bill.amount : -bill.amount),
                    0,
                );
                setState({
                    current: amountToNumber(balance.amount + delta),
                    loading: false,
                });
            })
            .catch(() => {
                if (!active) return;
                // 读取失败时至少展示基准值，避免首页出现空白。
                setState({
                    current: amountToNumber(balance.amount),
                    loading: false,
                });
            });

        return () => {
            active = false;
        };
    }, [bookId, balance, billRevision, stale]);

    return {
        balance,
        current: state.current,
        loading: state.loading,
        stale,
    };
}
