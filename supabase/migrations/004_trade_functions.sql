-- ========================================================
-- STOCKSENSEI MIGRATION 004: ATOMIC TRADE EXECUTION FUNCTION
-- Plpgsql function to execute Buy/Sell trades atomically
-- with row locking and balance/holdings validation
-- ========================================================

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
        -- Check cash balance
        IF v_current_cash < v_total_cost THEN
            RAISE EXCEPTION 'INSUFFICIENT_CASH';
        END IF;

        v_new_cash := v_current_cash - v_total_cost;

        -- Update portfolio cash
        UPDATE public.portfolios
        SET cash = v_new_cash
        WHERE id = v_portfolio_id;

        -- Lock and check existing holding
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
                updated_at = timezone('utc'::text, now())
            WHERE id = v_holding_id;
        ELSE
            v_new_qty := p_quantity;
            v_new_avg := ROUND(p_price, 2);

            INSERT INTO public.holdings (portfolio_id, ticker, quantity, avg_buy_price, updated_at)
            VALUES (v_portfolio_id, p_ticker, v_new_qty, v_new_avg, timezone('utc'::text, now()));
        END IF;

    ELSIF UPPER(p_trade_type) = 'SELL' THEN
        -- Lock and check existing holding
        SELECT id, quantity, avg_buy_price INTO v_holding_id, v_current_qty, v_current_avg
        FROM public.holdings
        WHERE portfolio_id = v_portfolio_id AND ticker = p_ticker
        FOR UPDATE;

        IF NOT FOUND OR v_current_qty < p_quantity THEN
            RAISE EXCEPTION 'INSUFFICIENT_QUANTITY';
        END IF;

        v_new_cash := v_current_cash + v_total_cost;
        v_new_qty := v_current_qty - p_quantity;

        -- Update portfolio cash
        UPDATE public.portfolios
        SET cash = v_new_cash
        WHERE id = v_portfolio_id;

        -- Update or delete holding
        IF v_new_qty = 0 THEN
            DELETE FROM public.holdings WHERE id = v_holding_id;
        ELSE
            UPDATE public.holdings
            SET quantity = v_new_qty,
                updated_at = timezone('utc'::text, now())
            WHERE id = v_holding_id;
        END IF;
    END IF;

    -- 4. Record trade in trades table
    INSERT INTO public.trades (portfolio_id, ticker, trade_type, quantity, price, timestamp)
    VALUES (v_portfolio_id, p_ticker, UPPER(p_trade_type), p_quantity, ROUND(p_price, 2), timezone('utc'::text, now()))
    RETURNING id INTO v_trade_id;

    -- 5. Return JSONB payload with execution details
    RETURN jsonb_build_object(
        'trade_id', v_trade_id,
        'new_cash', v_new_cash,
        'new_quantity', v_new_qty
    );
END;
$$;

-- Revoke execute from public, anon, and authenticated users (must only run via service_role)
REVOKE EXECUTE ON FUNCTION public.execute_trade(UUID, TEXT, TEXT, NUMERIC, NUMERIC) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.execute_trade(UUID, TEXT, TEXT, NUMERIC, NUMERIC) FROM anon;
REVOKE EXECUTE ON FUNCTION public.execute_trade(UUID, TEXT, TEXT, NUMERIC, NUMERIC) FROM authenticated;

-- Grant execution exclusively to service_role (backend admin client)
GRANT EXECUTE ON FUNCTION public.execute_trade(UUID, TEXT, TEXT, NUMERIC, NUMERIC) TO service_role;
