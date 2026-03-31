#!/usr/bin/env node
/**
 * Supabase Auth Phone provider'a Twilio bilgilerini Management API ile ekler.
 * Gerekli: .env.local içinde SUPABASE_ACCESS_TOKEN, SUPABASE_PROJECT_REF
 *          TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN (veya masaüstündeki twilio-credentials.txt)
 */

import dotenv from 'dotenv'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

dotenv.config({ path: '.env.local' })
dotenv.config()

const BASE = 'https://api.supabase.com/v1'
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN

function getTwilioCreds() {
  let accountSid, authToken, messageServiceSid
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    accountSid = process.env.TWILIO_ACCOUNT_SID
    authToken = process.env.TWILIO_AUTH_TOKEN
    messageServiceSid = process.env.TWILIO_MESSAGE_SERVICE_SID
  } else {
    const desktopPath = join(process.env.USERPROFILE || '', 'Desktop', 'twilio-credentials.txt')
    if (existsSync(desktopPath)) {
      const text = readFileSync(desktopPath, 'utf-8')
      accountSid = text.match(/Account SID \(Live\):\s*([A-Za-z0-9]+)/)?.[1]
      authToken = text.match(/Auth Token \(Live\):\s*([a-f0-9]+)/)?.[1]
      messageServiceSid = text.match(/Message Service SID:\s*(MG[a-z0-9]+)/i)?.[1]
    }
  }
  if (!accountSid || !authToken) return null
  return { accountSid, authToken, messageServiceSid: messageServiceSid || process.env.TWILIO_MESSAGE_SERVICE_SID }
}

async function fetchAPI(method, path, body = null) {
  const url = `${BASE}${path}`
  const opts = {
    method,
    headers: {
      Authorization: `Bearer ${ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
  }
  if (body && (method === 'PATCH' || method === 'POST')) {
    opts.body = JSON.stringify(body)
  }
  const res = await fetch(url, opts)
  const text = await res.text()
  if (!res.ok) {
    throw new Error(`API ${method} ${path}: ${res.status} - ${text}`)
  }
  return text ? JSON.parse(text) : {}
}

async function main() {
  if (!PROJECT_REF || !ACCESS_TOKEN) {
    console.error('Hata: SUPABASE_PROJECT_REF ve SUPABASE_ACCESS_TOKEN .env.local içinde olmalı.')
    process.exit(1)
  }

  const creds = getTwilioCreds()
  if (!creds) {
    console.error(
      'Hata: TWILIO_ACCOUNT_SID ve TWILIO_AUTH_TOKEN .env.local içinde olmalı veya masaüstünde twilio-credentials.txt'
    )
    process.exit(1)
  }

  console.log('Twilio bilgileri Supabase Auth\'a ekleniyor...')
  console.log('  Account SID:', creds.accountSid.slice(0, 8) + '...')

  const body = {
    sms_provider: 'twilio',
    sms_twilio_account_sid: creds.accountSid,
    sms_twilio_auth_token: creds.authToken,
    external_phone_enabled: true,
  }
  if (creds.messageServiceSid) {
    body.sms_twilio_message_service_sid = creds.messageServiceSid
    console.log('  Message Service SID:', creds.messageServiceSid)
  }

  await fetchAPI('PATCH', `/projects/${PROJECT_REF}/config/auth`, body)
  console.log('✓ Twilio Phone auth ayarları güncellendi.')
  if (!creds.messageServiceSid) {
    console.log('')
    console.log('UYARI: Message Service SID eksik. SMS çalışması için:')
    console.log('  1. Twilio Console → Messaging → Services → Create')
    console.log('  2. Telefon numaranızı servise ekleyin')
    console.log('  3. MG... SID\'yi twilio-credentials.txt\'e ekleyin veya')
    console.log('     TWILIO_MESSAGE_SERVICE_SID ile scripti tekrar çalıştırın')
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
