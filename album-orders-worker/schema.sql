CREATE TABLE IF NOT EXISTS album_orders (
  session_id TEXT PRIMARY KEY NOT NULL,
  payment_intent_id TEXT,
  album_code TEXT CHECK (album_code IS NULL OR length(album_code)=4),
  post_key TEXT,
  customer_email TEXT,
  amount_total INTEGER NOT NULL CHECK (amount_total > 0),
  currency TEXT NOT NULL,
  paid_at INTEGER NOT NULL,
  event_id TEXT,
  cover_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','delivered')),
  delivered_at INTEGER
);
CREATE INDEX IF NOT EXISTS album_orders_paid_at ON album_orders(paid_at DESC, session_id DESC);
