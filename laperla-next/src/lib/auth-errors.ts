/** Supabase Auth hatalarını Türkçeye çevir */
export function authErrorToTurkish(error: unknown): string {
  if (!error || typeof error !== 'object') return 'Bir hata oluştu.'
  const msg = (error as { message?: string }).message ?? ''
  if (msg.includes('Invalid login credentials')) return 'E-posta veya şifre hatalı.'
  if (msg.includes('Email not confirmed')) return 'E-posta adresinizi doğrulayın (gelen kutusu / spam).'
  if (msg.includes('User already registered')) return 'Bu e-posta adresi zaten kayıtlı.'
  if (msg.includes('Password should be at least')) return 'Şifre en az 6 karakter olmalıdır.'
  if (msg.includes('Unable to validate')) return 'E-posta adresi geçersiz.'
  if (msg.includes('Invalid phone number')) return 'Geçersiz telefon numarası.'
  if (msg.includes('Invalid OTP')) return 'Doğrulama kodu hatalı veya süresi dolmuş.'
  if (msg.includes('OTP expired')) return 'Doğrulama kodunun süresi doldu. Yeni kod isteyin.'
  if (msg.includes('rate limit')) return 'Çok fazla deneme. Lütfen biraz bekleyin.'
  if (msg.includes('Signup requires a valid password')) return 'Geçerli bir şifre girin.'
  return msg || 'Bir hata oluştu.'
}
