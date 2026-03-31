#!/usr/bin/env node
/** Mevcut auth config'i gösterir (debug) */
import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

const BASE = 'https://api.supabase.com/v1'
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN

async function main() {
  const res = await fetch(`${BASE}/projects/${PROJECT_REF}/config/auth`, {
    headers: { Authorization: `Bearer ${ACCESS_TOKEN}` },
  })
  const data = await res.json()
  console.log('SMS/Phone ile ilgili alanlar:')
  console.log('  sms_provider:', data.sms_provider)
  console.log('  external_phone_enabled:', data.external_phone_enabled)
  console.log('  sms_twilio_account_sid:', data.sms_twilio_account_sid ? data.sms_twilio_account_sid.slice(0, 12) + '...' : '(boş)')
  console.log('  sms_twilio_auth_token:', data.sms_twilio_auth_token ? '***var***' : '(boş)')
  console.log('  sms_twilio_message_service_sid:', data.sms_twilio_message_service_sid || '(boş)')
}

main().catch(console.error)
