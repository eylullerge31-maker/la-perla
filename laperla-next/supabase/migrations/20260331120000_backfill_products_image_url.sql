-- product_images satırı varken products.image_url boş kalan kayıtlar (vitrinde embed/RLS yüzünden görsel çıkmıyordu)
UPDATE public.products p
SET
  image_url = sub.url,
  updated_at = now()
FROM (
  SELECT DISTINCT ON (pi.product_id)
    pi.product_id,
    pi.url
  FROM public.product_images pi
  ORDER BY
    pi.product_id,
    pi.is_primary DESC NULLS LAST,
    pi.sort_order NULLS LAST,
    pi.created_at
) sub
WHERE p.id = sub.product_id
  AND (p.image_url IS NULL OR btrim(p.image_url) = '');
