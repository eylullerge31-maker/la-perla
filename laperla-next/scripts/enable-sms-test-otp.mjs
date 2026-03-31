#!/usr/bin/env node
/**
 * Geliştirme için test OTP'yi etkinleştirir — gerçek SMS gönderilmez.
 * Herhangi bir numara ile 123456 kodu kabul edilir (format: +90XXX=123456 vb.)
 */
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

const PROJECT_REF = process.env.SUPABASE_PROJECT_REF
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN

async function main() {
  const res = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}` },
  })
  const current = await res.json()

  const validUntil = new Date()
  validUntil.setMonth(validUntil.getMonth() + 1)

  const testNumbers = [
    '905551234567=123456',
    '15551234567=123456',
    '13185836906=123456',
    '905321234567=123456',
  ].join(',')

  const body = {
    sms_test_otp: testNumbers,
    sms_test_otp_valid_until: validUntil.toISOString(),
  }

  const patchRes = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!patchRes.ok) throw new Error(await patchRes.text())
  console.log('✓ Test OTP etkinleştirildi.')
  console.log('  Test numaraları: +905551234567, +15551234567, +13185836906, +905321234567')
  console.log('  Kod: 123456')
  console.log('  Geçerlilik:', validUntil.toISOString())
}

main().catch((e) => {
  console.error('Hata:', e.message)
  process.exit(1)
})
