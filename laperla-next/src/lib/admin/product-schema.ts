import { z } from 'zod'

export const productFormSchema = z.object({
  name: z.string().min(2, 'İsim gerekli'),
  slug: z.string().min(1, 'Slug gerekli'),
  brand: z.string().optional(),
  description: z.string().optional(),
  price: z.coerce.number().min(0),
  old_price: z.string().transform((s) => {
    if (!s.trim()) return null
    const n = Number(String(s).replace(',', '.'))
    if (!Number.isFinite(n) || n < 0) return null
    return n
  }),
  category: z.enum(['esarp', 'canta', 'taki', 'aksesuar']),
  badge: z.enum(['', 'Yeni', 'İndirim']).transform((v) => (v === '' ? null : v)),
  stock: z.coerce.number().int().min(0),
  is_active: z.boolean(),
  is_featured: z.boolean(),
  bg_gradient: z.string().optional(),
})

export type ProductFormInput = z.input<typeof productFormSchema>
export type ProductFormValues = z.infer<typeof productFormSchema>
