#!/usr/bin/env node
/**
 * Supabase Auth redirect URL'lerini Management API ile ayarlar.
 * Gerekli: .env.local içinde SUPABASE_ACCESS_TOKEN ve SUPABASE_PROJECT_REF
 *
 * Token: Supabase Dashboard → Account → Access Tokens
 * Site URL ve Redirect URLs: Authentication → URL Configuration
 */

import dotenv from 'dotenv'
dotenv.config({ path: '.env.local' })
dotenv.config()

const BASE = 'https://api.supabase.com/v1'
const PROJECT_REF = process.env.SUPABASE_PROJECT_REF
const ACCESS_TOKEN = process.env.SUPABASE_ACCESS_TOKEN

const REDIRECT_URLS_TO_ADD = [
  'http://localhost:3000/auth/callback',
  'http://localhost:3000/**',
]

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

function parseUriAllowList(val) {
  if (!val || typeof val !== 'string') return []
  return val
    .split(/[\n,]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function serializeUriAllowList(arr) {
  return [...new Set(arr)].join('\n')
}

async function main() {
  if (!PROJECT_REF || !ACCESS_TOKEN) {
    console.error('Hata: SUPABASE_PROJECT_REF ve SUPABASE_ACCESS_TOKEN .env.local içinde olmalı.')
    process.exit(1)
  }

  console.log('Mevcut auth config alınıyor...')
  const current = await fetchAPI('GET', `/projects/${PROJECT_REF}/config/auth`)
  const siteUrl = current.site_url || ''
  let uriList = parseUriAllowList(current.uri_allow_list)

  console.log('  site_url:', siteUrl || '(boş)')
  console.log('  mevcut redirect URL sayısı:', uriList.length)

  const before = uriList.length
  for (const url of REDIRECT_URLS_TO_ADD) {
    if (!uriList.includes(url)) {
      uriList.push(url)
      console.log('  + ekleniyor:', url)
    }
  }

  const siteUrlToSet = siteUrl || 'http://localhost:3000'
  if (siteUrl !== siteUrlToSet) {
    console.log('  site_url güncelleniyor:', siteUrlToSet)
  }

  if (uriList.length === before && siteUrl === siteUrlToSet) {
    console.log('Değişiklik yok, çıkılıyor.')
    return
  }

  const body = {
    site_url: siteUrlToSet,
    uri_allow_list: serializeUriAllowList(uriList),
  }

  console.log('Auth config güncelleniyor...')
  await fetchAPI('PATCH', `/projects/${PROJECT_REF}/config/auth`, body)
  console.log('✓ Auth redirect URL ayarları güncellendi.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
