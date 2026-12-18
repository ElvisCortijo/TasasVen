import https from 'node:https'
import tls from 'node:tls'
import { SECTIGO_OV_R36 } from './bcv-cert'

const BCV_URL = 'https://www.bcv.org.ve/'
const ca = [...tls.rootCertificates, SECTIGO_OV_R36]

export type BcvRates = { usd?: number; eur?: number; date?: string }

function download(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { ca, timeout: 15000, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; TasaVen/1.0)', Accept: 'text/html' } }, response => {
      if (response.statusCode !== 200) {
        response.resume()
        reject(new Error(`BCV respondió ${response.statusCode}`))
        return
      }
      response.setEncoding('utf8')
      let body = ''
      response.on('data', chunk => { body += chunk })
      response.on('end', () => resolve(body))
      response.on('error', reject)
    })
    request.on('timeout', () => request.destroy(new Error('BCV no respondió a tiempo')))
    request.on('error', reject)
  })
}

function readRate(html: string, id: string): number | undefined {
  const match = html.match(new RegExp(`id="${id}"[\\s\\S]*?<strong[^>]*>\\s*([\\d.,]+)\\s*</strong>`))
  if (!match) return undefined
  const value = Number(match[1].replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(value) && value > 0 ? value : undefined
}

/** Extrae las tasas de los bloques `<div id="dolar">` y `<div id="euro">` de la página principal del BCV. */
export function parseBcvHtml(html: string): BcvRates {
  const usd = readRate(html, 'dolar')
  const eur = readRate(html, 'euro')
  if (usd === undefined && eur === undefined) throw new Error('No se encontraron tasas en la página del BCV')
  const date = html.match(/Fecha Valor:[\s\S]*?content="([^"]+)"/)?.[1]
  return { usd, eur, date }
}

export async function fetchBcvRates(): Promise<BcvRates> {
  return parseBcvHtml(await download(BCV_URL))
}
