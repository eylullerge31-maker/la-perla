-- Aşama 4: Atomik sipariş, sipariş no (LP-YYYY-NNNN), stok, iptal, iade alanları, admin sipariş yönetimi
-- Not: Aşama 2 henüz uygulanmamış projelerde RLS için admin yardımcı fonksiyonu burada da tanımlanır.

CREATE OR REPLACE FUNCTION public.laperla_is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
      OR coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false);
$$;

-- ---------------------------------------------------------------------------
-- Sipariş numarası sayacı (yıl bazlı)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_counters (
  year INTEGER PRIMARY KEY,
  counter INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------------
-- İade alanları (sipariş status akışından ayrı)
-- ---------------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS return_status TEXT,
  ADD COLUMN IF NOT EXISTS return_note TEXT,
  ADD COLUMN IF NOT EXISTS return_requested_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS customer_email TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'orders_return_status_check'
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT orders_return_status_check CHECK (
        return_status IS NULL
        OR return_status IN ('requested', 'approved', 'refused', 'refunded')
      );
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- place_order: fiyat/stok sunucuda doğrulanır; 500+ TL kargo ücretsiz
-- p_items: [{"product_id":"uuid","quantity":2}, ...]
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.place_order(
  p_shipping_address JSONB,
  p_payment_method TEXT,
  p_items JSONB,
  p_shipping_cost NUMERIC,
  p_discount NUMERIC,
  p_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_customer_email TEXT := auth.jwt() ->> 'email';
  v_year INT := EXTRACT(YEAR FROM now())::INT;
  v_seq INT;
  v_order_num TEXT;
  v_order_id UUID;
  elem JSONB;
  v_pid UUID;
  v_qty INT;
  v_stock INT;
  v_price NUMERIC;
  v_name TEXT;
  v_brand TEXT;
  v_img TEXT;
  v_subtotal NUMERIC := 0;
  v_line NUMERIC;
  v_total NUMERIC;
  v_ship NUMERIC := COALESCE(p_shipping_cost, 0);
  v_disc NUMERIC := COALESCE(p_discount, 0);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Giriş gerekli';
  END IF;

  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Sepet boş';
  END IF;

  FOR elem IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_pid := (elem->>'product_id')::UUID;
    v_qty := COALESCE(NULLIF(elem->>'quantity', '')::INT, 1);
    IF v_qty < 1 THEN
      RAISE EXCEPTION 'Geçersiz adet';
    END IF;

    SELECT p.stock, p.price, p.name, p.brand, p.image_url
    INTO v_stock, v_price, v_name, v_brand, v_img
    FROM products p
    WHERE p.id = v_pid AND p.is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Ürün bulunamadı veya pasif';
    END IF;
    IF v_stock < v_qty THEN
      RAISE EXCEPTION 'Yetersiz stok: %', v_name;
    END IF;

    v_line := v_price * v_qty;
    v_subtotal := v_subtotal + v_line;
  END LOOP;

  IF v_subtotal >= 500 THEN
    v_ship := 0;
  END IF;

  v_total := v_subtotal + v_ship - v_disc;
  IF v_total < 0 THEN
    v_total := 0;
  END IF;

  INSERT INTO order_counters (year, counter)
  VALUES (v_year, 1)
  ON CONFLICT (year) DO UPDATE
  SET counter = order_counters.counter + 1
  RETURNING counter INTO v_seq;

  v_order_num := 'LP-' || v_year::TEXT || '-' || lpad(v_seq::TEXT, 4, '0');

  INSERT INTO orders (
    order_number, user_id, status, total, subtotal, shipping_cost, discount,
    payment_method, payment_status, shipping_address, notes, customer_email
  )
  VALUES (
    v_order_num, v_uid, 'pending', v_total, v_subtotal, v_ship, v_disc,
    p_payment_method, 'pending', p_shipping_address, NULLIF(trim(p_notes), ''),
    NULLIF(trim(v_customer_email), '')
  )
  RETURNING id INTO v_order_id;

  FOR elem IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_pid := (elem->>'product_id')::UUID;
    v_qty := COALESCE(NULLIF(elem->>'quantity', '')::INT, 1);

    SELECT p.price, p.name, p.brand, p.image_url
    INTO v_price, v_name, v_brand, v_img
    FROM products p WHERE p.id = v_pid;

    v_line := v_price * v_qty;

    INSERT INTO order_items (
      order_id, product_id, product_name, product_image, brand, price, quantity, subtotal
    )
    VALUES (
      v_order_id, v_pid, v_name, v_img, v_brand, v_price, v_qty, v_line
    );

    UPDATE products
    SET stock = stock - v_qty, updated_at = now()
    WHERE id = v_pid;
  END LOOP;

  RETURN jsonb_build_object('order_id', v_order_id, 'order_number', v_order_num);
END;
$$;

REVOKE ALL ON FUNCTION public.place_order(JSONB, TEXT, JSONB, NUMERIC, NUMERIC, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.place_order(JSONB, TEXT, JSONB, NUMERIC, NUMERIC, TEXT) TO authenticated;

-- ---------------------------------------------------------------------------
-- İptal: yalnızca pending; stok iade
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cancel_own_order(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_status TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Giriş gerekli';
  END IF;

  SELECT status INTO v_status
  FROM orders
  WHERE id = p_order_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Sipariş bulunamadı';
  END IF;
  IF v_status IS DISTINCT FROM 'pending' THEN
    RAISE EXCEPTION 'Yalnızca beklemedeki sipariş iptal edilebilir';
  END IF;

  UPDATE products p
  SET
    stock = p.stock + oi.quantity,
    updated_at = now()
  FROM order_items oi
  WHERE oi.order_id = p_order_id
    AND oi.product_id IS NOT NULL
    AND p.id = oi.product_id;

  UPDATE orders
  SET status = 'cancelled', updated_at = now()
  WHERE id = p_order_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_own_order(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_own_order(UUID) TO authenticated;

-- ---------------------------------------------------------------------------
-- İade talebi: teslim edildi + son 14 gün içinde güncellenmiş
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.request_order_return(p_order_id UUID, p_note TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  n INT;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Giriş gerekli';
  END IF;

  UPDATE orders
  SET
    return_status = 'requested',
    return_note = NULLIF(trim(p_note), ''),
    return_requested_at = now(),
    updated_at = now()
  WHERE id = p_order_id
    AND user_id = v_uid
    AND status = 'delivered'
    AND return_status IS NULL
    AND updated_at >= now() - INTERVAL '14 days';

  GET DIAGNOSTICS n = ROW_COUNT;
  IF n = 0 THEN
    RAISE EXCEPTION 'İade talebi oluşturulamadı (süre veya durum uygun değil)';
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.request_order_return(UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_order_return(UUID, TEXT) TO authenticated;

-- ---------------------------------------------------------------------------
-- RLS: kullanıcıların sipariş satırını keyfi güncellemesini kaldır; admin tam yetki
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "orders_update_own" ON public.orders;
DROP POLICY IF EXISTS "orders_admin_all" ON public.orders;
DROP POLICY IF EXISTS "order_items_admin_all" ON public.order_items;

CREATE POLICY "orders_admin_all" ON public.orders
  FOR ALL
  TO authenticated
  USING (public.laperla_is_admin())
  WITH CHECK (public.laperla_is_admin());

CREATE POLICY "order_items_admin_all" ON public.order_items
  FOR ALL
  TO authenticated
  USING (public.laperla_is_admin())
  WITH CHECK (public.laperla_is_admin());
