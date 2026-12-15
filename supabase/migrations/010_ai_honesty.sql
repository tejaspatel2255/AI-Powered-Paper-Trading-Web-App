-- ========================================================
-- STOCKSENSEI MIGRATION 010: HONEST AI SIGNAL METADATA
-- Adds calibrated probability, majority baseline, sample count,
-- and low_confidence flag to public.stock_signals.
-- ========================================================

ALTER TABLE public.stock_signals
    ADD COLUMN IF NOT EXISTS model_probability NUMERIC(5, 2),
    ADD COLUMN IF NOT EXISTS majority_baseline NUMERIC(5, 2),
    ADD COLUMN IF NOT EXISTS validation_samples INT,
    ADD COLUMN IF NOT EXISTS low_confidence BOOLEAN NOT NULL DEFAULT false;
