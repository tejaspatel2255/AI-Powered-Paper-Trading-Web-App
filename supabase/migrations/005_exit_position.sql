-- ========================================================
-- STOCKSENSEI MIGRATION 005: ATOMIC EXIT POSITION & EXITED TRADES
-- 1. Adds execute_exit_position(p_user_id, p_ticker, p_price) RPC
-- 2. Updates execute_trade(...) so SELLs record exited_trades atomically
-- 3. Idempotent one-time backfill of exited_trades from historical trades
-- ========================================================

-- ========================================================
-- RULE FOR PARTIAL vs FULL SELLS IN exited_trades:
-- Every SELL (both partial and full) inserts a row into public.exited_trades
-- for the sold quantity (p_quantity) using the holding's current weighted-average
-- buy price (avg_buy_price). Partial sells do not alter avg_buy_price on the
-- remaining holding, so each realized tranche has an exact cost basis and
-- realized P&L = ROUND((p_price - avg_buy_price) * p_quantity, 2).
-- ========================================================

-- 1. Atomic full-position exit RPC
CREATE OR REPLACE FUNCTION public.execute_exit_position(
    p_user_id UUID,
    p_ticker TEXT,
    p_price NUMERIC
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_portfolio_id UUID;
    v_current_cash NUMERIC(15, 2);
    v_holding_id UUID;
    v_current_qty NUMERIC(15, 4);
    v_current_avg NUMERIC(15, 2);
    v_total_proceeds NUMERIC(15, 2);
    v_total_cost NUMERIC(15, 2);
    v_new_cash NUMERIC(15, 2);
    v_profit_loss NUMERIC(15, 2);
    v_profit_loss_pct NUMERIC(15, 2);
    v_trade_id UUID;
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
    IF p_ticker IS NULL OR LENGTH(TRIM(p_ticker)) = 0 THEN
        RAISE EXCEPTION 'INVALID_TICKER: Ticker must be non-empty';
    END IF;

    IF p_price IS NULL OR p_price <= 0 THEN
        RAISE EXCEPTION 'INVALID_PRICE: Price must be greater than zero';
    END IF;

    -- Lock portfolio row FOR UPDATE
    SELECT id, cash INTO v_portfolio_id, v_current_cash
    FROM public.portfolios
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PORTFOLIO_NOT_FOUND';
    END IF;

    -- Lock holding row FOR UPDATE
    SELECT id, quantity, avg_buy_price INTO v_holding_id, v_current_qty, v_current_avg
    FROM public.holdings
    WHERE portfolio_id = v_portfolio_id AND ticker = p_ticker
    FOR UPDATE;

    IF NOT FOUND OR v_current_qty <= 0 THEN
        RAISE EXCEPTION 'HOLDING_NOT_FOUND';
    END IF;

    v_total_proceeds := ROUND(p_price * v_current_qty, 2);
    v_total_cost := ROUND(v_current_avg * v_current_qty, 2);
    v_new_cash := v_current_cash + v_total_proceeds;
    v_profit_loss := ROUND(v_total_proceeds - v_total_cost, 2);
    v_profit_loss_pct := CASE
        WHEN v_total_cost > 0 THEN ROUND((v_profit_loss / v_total_cost) * 100, 2)
        ELSE 0.00
    END;

    -- Credit cash
    UPDATE public.portfolios
    SET cash = v_new_cash
    WHERE id = v_portfolio_id;

    -- Delete full holding
    DELETE FROM public.holdings
    WHERE id = v_holding_id;

    -- Insert SELL trade record
    INSERT INTO public.trades (portfolio_id, ticker, trade_type, quantity, price, timestamp)
    VALUES (v_portfolio_id, p_ticker, 'SELL', v_current_qty, ROUND(p_price, 2), v_now)
    RETURNING id INTO v_trade_id;

    -- Insert exited_trades record
    INSERT INTO public.exited_trades (
        portfolio_id,
        ticker,
        quantity,
        avg_buy_price,
        exit_price,
        profit_loss,
        profit_loss_percent,
        closed_at
    )
    VALUES (
        v_portfolio_id,
        p_ticker,
        v_current_qty,
        ROUND(v_current_avg, 2),
        ROUND(p_price, 2),
        v_profit_loss,
        v_profit_loss_pct,
        v_now
    );

    RETURN jsonb_build_object(
        'trade_id', v_trade_id,
        'ticker', p_ticker,
        'quantity', v_current_qty,
        'avg_buy_price', ROUND(v_current_avg, 2),
        'exit_price', ROUND(p_price, 2),
        'total_proceeds', v_total_proceeds,
        'profit_loss', v_profit_loss,
        'profit_loss_percent', v_profit_loss_pct,
        'new_cash', v_new_cash
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.execute_exit_position(UUID, TEXT, NUMERIC) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.execute_exit_position(UUID, TEXT, NUMERIC) FROM anon;
REVOKE EXECUTE ON FUNCTION public.execute_exit_position(UUID, TEXT, NUMERIC) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.execute_exit_position(UUID, TEXT, NUMERIC) TO service_role;


-- 2. Update execute_trade so SELLs atomically record realized P&L in exited_trades
CREATE OR REPLACE FUNCTION public.execute_trade(
    p_user_id UUID,
    p_ticker TEXT,
    p_trade_type TEXT,
    p_quantity NUMERIC,
    p_price NUMERIC
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_portfolio_id UUID;
    v_current_cash NUMERIC(15, 2);
    v_total_cost NUMERIC(15, 2);
    v_new_cash NUMERIC(15, 2);
    v_holding_id UUID;
    v_current_qty NUMERIC(15, 4);
    v_current_avg NUMERIC(15, 2);
    v_new_qty NUMERIC(15, 4);
    v_new_avg NUMERIC(15, 2);
    v_trade_id UUID;
    v_sell_cost NUMERIC(15, 2);
    v_profit_loss NUMERIC(15, 2);
    v_profit_loss_pct NUMERIC(15, 2);
    v_now TIMESTAMPTZ := timezone('utc'::text, now());
BEGIN
    -- 1. Validate inputs
    IF p_quantity <= 0 THEN
        RAISE EXCEPTION 'INVALID_QUANTITY: Quantity must be greater than zero';
    END IF;

    IF p_price <= 0 THEN
        RAISE EXCEPTION 'INVALID_PRICE: Price must be greater than zero';
    END IF;

    IF UPPER(p_trade_type) NOT IN ('BUY', 'SELL') THEN
        RAISE EXCEPTION 'INVALID_TRADE_TYPE: Trade type must be BUY or SELL';
    END IF;

    -- 2. Lock the user's portfolio row FOR UPDATE to prevent concurrent double-spends
    SELECT id, cash INTO v_portfolio_id, v_current_cash
    FROM public.portfolios
    WHERE user_id = p_user_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'PORTFOLIO_NOT_FOUND';
    END IF;

    v_total_cost := ROUND(p_price * p_quantity, 2);

    -- 3. Execute BUY or SELL logic atomically
    IF UPPER(p_trade_type) = 'BUY' THEN
        IF v_current_cash < v_total_cost THEN
            RAISE EXCEPTION 'INSUFFICIENT_CASH';
        END IF;

        v_new_cash := v_current_cash - v_total_cost;

        UPDATE public.portfolios
        SET cash = v_new_cash
        WHERE id = v_portfolio_id;

        SELECT id, quantity, avg_buy_price INTO v_holding_id, v_current_qty, v_current_avg
        FROM public.holdings
        WHERE portfolio_id = v_portfolio_id AND ticker = p_ticker
        FOR UPDATE;

        IF FOUND THEN
            v_new_qty := v_current_qty + p_quantity;
            v_new_avg := ROUND(((v_current_qty * v_current_avg) + v_total_cost) / v_new_qty, 2);

            UPDATE public.holdings
            SET quantity = v_new_qty,
                avg_buy_price = v_new_avg,
                updated_at = v_now
            WHERE id = v_holding_id;
        ELSE
            v_new_qty := p_quantity;
            v_new_avg := ROUND(p_price, 2);

            INSERT INTO public.holdings (portfolio_id, ticker, quantity, avg_buy_price, updated_at)
            VALUES (v_portfolio_id, p_ticker, v_new_qty, v_new_avg, v_now);
        END IF;

    ELSIF UPPER(p_trade_type) = 'SELL' THEN
        SELECT id, quantity, avg_buy_price INTO v_holding_id, v_current_qty, v_current_avg
        FROM public.holdings
        WHERE portfolio_id = v_portfolio_id AND ticker = p_ticker
        FOR UPDATE;

        IF NOT FOUND OR v_current_qty < p_quantity THEN
            RAISE EXCEPTION 'INSUFFICIENT_QUANTITY';
        END IF;

        v_new_cash := v_current_cash + v_total_cost;
        v_new_qty := v_current_qty - p_quantity;

        UPDATE public.portfolios
        SET cash = v_new_cash
        WHERE id = v_portfolio_id;

        IF v_new_qty = 0 THEN
            DELETE FROM public.holdings WHERE id = v_holding_id;
        ELSE
            UPDATE public.holdings
            SET quantity = v_new_qty,
                updated_at = v_now
            WHERE id = v_holding_id;
        END IF;

        -- Record realized P&L in exited_trades for every SELL (partial or full)
        v_sell_cost := ROUND(v_current_avg * p_quantity, 2);
        v_profit_loss := ROUND(v_total_cost - v_sell_cost, 2);
        v_profit_loss_pct := CASE
            WHEN v_sell_cost > 0 THEN ROUND((v_profit_loss / v_sell_cost) * 100, 2)
            ELSE 0.00
        END;

        INSERT INTO public.exited_trades (
            portfolio_id,
            ticker,
            quantity,
            avg_buy_price,
            exit_price,
            profit_loss,
            profit_loss_percent,
            closed_at
        )
        VALUES (
            v_portfolio_id,
            p_ticker,
            p_quantity,
            ROUND(v_current_avg, 2),
            ROUND(p_price, 2),
            v_profit_loss,
            v_profit_loss_pct,
            v_now
        );
    END IF;

    -- 4. Record trade in trades table
    INSERT INTO public.trades (portfolio_id, ticker, trade_type, quantity, price, timestamp)
    VALUES (v_portfolio_id, p_ticker, UPPER(p_trade_type), p_quantity, ROUND(p_price, 2), v_now)
    RETURNING id INTO v_trade_id;

    -- 5. Return JSONB payload with execution details
    RETURN jsonb_build_object(
        'trade_id', v_trade_id,
        'new_cash', v_new_cash,
        'new_quantity', v_new_qty
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.execute_trade(UUID, TEXT, TEXT, NUMERIC, NUMERIC) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.execute_trade(UUID, TEXT, TEXT, NUMERIC, NUMERIC) FROM anon;
REVOKE EXECUTE ON FUNCTION public.execute_trade(UUID, TEXT, TEXT, NUMERIC, NUMERIC) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.execute_trade(UUID, TEXT, TEXT, NUMERIC, NUMERIC) TO service_role;


-- 3. One-time idempotent backfill of exited_trades from historical trades
DO $$
DECLARE
    v_pair RECORD;
    v_trade RECORD;
    v_qty NUMERIC(15, 4);
    v_avg NUMERIC(18, 6);
    v_new_qty NUMERIC(15, 4);
    v_avg_rounded NUMERIC(15, 2);
    v_sell_cost NUMERIC(15, 2);
    v_sell_proceeds NUMERIC(15, 2);
    v_pnl NUMERIC(15, 2);
    v_pnl_pct NUMERIC(15, 2);
BEGIN
    FOR v_pair IN
        SELECT DISTINCT portfolio_id, ticker
        FROM public.trades
    LOOP
        v_qty := 0;
        v_avg := 0;

        FOR v_trade IN
            SELECT id, trade_type, quantity, price, timestamp
            FROM public.trades
            WHERE portfolio_id = v_pair.portfolio_id
              AND ticker = v_pair.ticker
            ORDER BY timestamp ASC, id ASC
        LOOP
            IF UPPER(v_trade.trade_type) = 'BUY' THEN
                v_new_qty := v_qty + v_trade.quantity;
                IF v_new_qty > 0 THEN
                    v_avg := ((v_qty * v_avg) + (v_trade.quantity * v_trade.price)) / v_new_qty;
                ELSE
                    v_avg := 0;
                END IF;
                v_qty := v_new_qty;

            ELSIF UPPER(v_trade.trade_type) = 'SELL' THEN
                v_avg_rounded := CASE WHEN v_avg > 0 THEN ROUND(v_avg, 2) ELSE ROUND(v_trade.price, 2) END;
                v_sell_cost := ROUND(v_avg_rounded * v_trade.quantity, 2);
                v_sell_proceeds := ROUND(v_trade.price * v_trade.quantity, 2);
                v_pnl := ROUND(v_sell_proceeds - v_sell_cost, 2);
                v_pnl_pct := CASE
                    WHEN v_sell_cost > 0 THEN ROUND((v_pnl / v_sell_cost) * 100, 2)
                    ELSE 0.00
                END;

                -- Insert only if no matching exited_trades row already exists (idempotent)
                IF NOT EXISTS (
                    SELECT 1
                    FROM public.exited_trades et
                    WHERE et.portfolio_id = v_pair.portfolio_id
                      AND et.ticker = v_pair.ticker
                      AND et.quantity = v_trade.quantity
                      AND et.exit_price = ROUND(v_trade.price, 2)
                      AND ABS(EXTRACT(EPOCH FROM (et.closed_at - v_trade.timestamp))) < 5
                ) THEN
                    INSERT INTO public.exited_trades (
                        portfolio_id,
                        ticker,
                        quantity,
                        avg_buy_price,
                        exit_price,
                        profit_loss,
                        profit_loss_percent,
                        closed_at
                    )
                    VALUES (
                        v_pair.portfolio_id,
                        v_pair.ticker,
                        v_trade.quantity,
                        v_avg_rounded,
                        ROUND(v_trade.price, 2),
                        v_pnl,
                        v_pnl_pct,
                        v_trade.timestamp
                    );
                END IF;

                v_qty := GREATEST(0, v_qty - v_trade.quantity);
                IF v_qty = 0 THEN
                    v_avg := 0;
                END IF;
            END IF;
        END LOOP;
    END LOOP;
END;
$$;
