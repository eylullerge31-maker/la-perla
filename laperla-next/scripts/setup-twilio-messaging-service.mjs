#!/usr/bin/env node
/**
 * Twilio Messaging Service oluşturur, numarayı ekler, Supabase'e yazar.
 */
import dotenv from 'dotenv'
import { readFileSync, existsSync, appendFileSync } from 'fs'
import { join } from 'path'

dotenv.config({ path: '.env.local' })
dotenv.config()

const PROJECT_REF = process.env.SUPABASE_PROJECT_REF
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN

function getTwilioCreds() {
  const desktopPath = join(process.env.USERPROFILE || '', 'Desktop', 'twilio-credentials.txt')
  if (existsSync(desktopPath)) {
    const text = readFileSync(desktopPath, 'utf-8')
    const accountSid = text.match(/Account SID \(Live\):\s*([A-Za-z0-9]+)/)?.[1]
    const authToken = text.match(/Auth Token \(Live\):\s*([a-f0-9]+)/)?.[1]
    if (accountSid && authToken) return { accountSid, authToken }
  }
  return null
}

async function twilioRequest(accountSid, authToken, method, url, body = null) {
  const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64')
  const opts = {
    method,
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
  }
  if (body) opts.body = new URLSearchParams(body).toString()
  const res = await fetch(url, opts)
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.message || data.error_message || res.statusText)
  return data
}

async function main() {
  const creds = getTwilioCreds()
  if (!creds) throw new Error('twilio-credentials.txt bulunamadı veya Account SID/Auth Token eksik')

  const { accountSid, authToken } = creds
  const auth = Buffer.from(`${accountSid}:${authToken}`).toString('base64')

  console.log('1. Twilio numaraları listeleniyor...')
  const listRes = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/IncomingPhoneNumbers.json`,
    { headers: { Authorization: `Basic ${auth}` } }
  )
  const listData = await listRes.json()
  const numbers = listData.incoming_phone_numbers || []
  if (!numbers.length) throw new Error('Twilio hesabında telefon numarası yok. Önce Buy a number ile alın.')
  const phone = numbers[0]
  console.log('   Bulunan:', phone.phone_number, '(SID:', phone.sid + ')')

  console.log('2. Messaging Service oluşturuluyor...')
  const createRes = await fetch('https://messaging.twilio.com/v1/Services', {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ FriendlyName: 'La Perla SMS' }).toString(),
  })
  const svc = await createRes.json()
  if (!createRes.ok) throw new Error(svc.message || svc.error_message || createRes.statusText)
  const serviceSid = svc.sid
  console.log('   Service SID:', serviceSid)

  console.log('3. Numarayı servise ekleniyor...')
  const addRes = await fetch(`https://messaging.twilio.com/v1/Services/${serviceSid}/PhoneNumbers`, {
    method: 'POST',
    headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ PhoneNumberSid: phone.sid }).toString(),
  })
  const addData = await addRes.json()
  if (!addRes.ok) {
    if (addRes.status === 409 || addData.code === 50413) console.log('   (Zaten ekli)')
    else throw new Error(addData.message || addData.error_message || addRes.statusText)
  } else console.log('   ✓ Eklendi')

  console.log('4. Supabase Auth\'a yazılıyor...')
  const body = {
    sms_provider: 'twilio',
    sms_twilio_account_sid: accountSid,
    sms_twilio_auth_token: authToken,
    sms_twilio_message_service_sid: serviceSid,
    external_phone_enabled: true,
  }
  const patchRes = await fetch(`https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!patchRes.ok) throw new Error(await patchRes.text())
  console.log('   ✓ Güncellendi')

  const desktopPath = join(process.env.USERPROFILE || '', 'Desktop', 'twilio-credentials.txt')
  const fileContent = readFileSync(desktopPath, 'utf-8')
  if (!fileContent.includes('Message Service SID')) {
    appendFileSync(desktopPath, `\nMessage Service SID: ${serviceSid}\n`)
  }

  console.log('')
  console.log('✓ Tamamlandı. /giris → Telefon sekmesinden deneyin.')
}

main().catch((e) => {
  console.error('Hata:', e.message)
  process.exit(1)
})
