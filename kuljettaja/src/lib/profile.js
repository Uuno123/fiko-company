import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { EXAMPLE_DELIVERIES } from './exampleEarnings'
import { formatPhone } from './phone'
import { isExample } from './reviews'
import { supabase } from './supabase'

// Kuljettajan omat tiedot (couriers) luettavassa muodossa. Kulkuneuvon nimet
// samat kuin asiakkaalla verkkosivulla.
export const VEHICLES = { bike: 'Polkupyörä', ebike: 'Sähköpyörä', scooter: 'Mopo', car: 'Auto' }
export const BILLING = { own_company: 'Oma yritys', ukko: 'UKKO.fi', eezy: 'Eezy' }

export const vehicleName = ({ vehicle }) => VEHICLES[vehicle] ?? 'Kuljettaja'
// Rivien selitteet Profiilissa: tyhjästäkin kerrotaan, mitä puuttuu.
export const vehicleText = ({ vehicle }) => VEHICLES[vehicle] ?? 'Ei valittu'
export const cityName = ({ city }) => (city ? city.charAt(0).toUpperCase() + city.slice(1) : '')
export const billingName = (courier) => BILLING[courier.billing_method] ?? ''
export const phoneText = ({ phone }) => (phone ? formatPhone(phone) : '')
// Tilinumerosta näytetään vain loppu.
export const accountEnd = ({ iban }) => (iban ? iban.replace(/\s/g, '').slice(-4) : '')

const nameParts = ({ name }) => (name ?? '').trim().split(/\s+/)
// "Janne K.", sama kuin asiakkaalla (courier_public_name, 0062).
export function publicName(courier) {
  const [first, second] = nameParts(courier)
  return second ? `${first} ${second[0]}.` : first || 'Kuljettaja'
}

export const photoUrl = ({ photo_path: path }) => (path ? supabase.storage.from('courier-photos').getPublicUrl(path).data.publicUrl : null)

// Toimitettujen tilausten määrä, null kunnes se on haettu.
export function useDeliveries(courier) {
  const example = isExample(courier)
  const [count, setCount] = useState(example ? EXAMPLE_DELIVERIES : null)
  useFocusEffect(
    useCallback(() => {
      if (example) return undefined
      let cancelled = false
      supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('courier_id', courier.id)
        .eq('courier_status', 'delivered')
        .then((result) => !cancelled && !result.error && setCount(result.count))
      return () => {
        cancelled = true
      }
    }, [courier.id, example]),
  )
  return count
}

const DOCUMENTS = { id_card: 'Henkilökortti tai passi', driving_licence: 'Ajokortti', business_register: 'Y-tunnus tai kaupparekisteriote', bank_proof: 'Todiste tilinumerosta' }
const STATUS = { approved: 'Hyväksytty', pending: 'Tarkistettavana', rejected: 'Hylätty', missing: 'Puuttuu' }

// Sama sääntö kuin palvelimella (courier_missing_documents, 0053).
const isRequired = (type, courier) =>
  type === 'id_card' ||
  (type === 'driving_licence' && ['car', 'scooter'].includes(courier.vehicle)) ||
  (type === 'bank_proof' && courier.billing_method === 'own_company')

// rows uusin ensin. Hyväksytty kuva pysyy voimassa, vaikka uusi odottaisi tarkistusta.
function toDocuments(rows, courier) {
  return Object.entries(DOCUMENTS).flatMap(([type, title]) => {
    const own = rows.filter((row) => row.type === type)
    const row = own.find(({ status }) => status === 'approved') ?? own[0]
    if (!row && !isRequired(type, courier)) return []
    const status = row?.status ?? 'missing'
    const note = status === 'rejected' && row.admin_note?.trim()
    return { type, title, status, text: note ? `${STATUS[status]}: ${note}` : STATUS[status], required: isRequired(type, courier) }
  })
}

// Pakollisten dokumenttien tila Profiilin riville: { state, title, text }, null kunnes haettu.
export function documentsStatus({ documents }) {
  if (!documents) return null
  const open = documents.filter(({ required, status }) => required && status !== 'approved')
  if (!open.length) return { state: 'approved', title: 'Dokumentit', text: 'Kaikki on hyväksytty' }
  const missing = open.filter(({ status }) => status !== 'pending')
  if (!missing.length) return { state: 'pending', title: 'Dokumentteja tarkistetaan', text: 'Voit ottaa keikkoja, kun ne on hyväksytty.' }
  const [first] = missing
  return {
    state: 'missing',
    title: missing.length > 1 ? `${missing.length} dokumenttia puuttuu` : `${first.title} ${first.status === 'rejected' ? 'hylättiin' : 'puuttuu'}`,
    text: 'Tarvitsemme kuvan, ennen kuin voit ottaa keikkoja.',
  }
}

export function useDocuments(courier) {
  const [state, setState] = useState({ rows: null, failed: false })
  useFocusEffect(
    useCallback(() => {
      let cancelled = false
      supabase
        .from('courier_documents')
        .select('type, status, admin_note, created_at')
        .eq('courier_id', courier.id)
        .order('created_at', { ascending: false })
        .then(({ data, error }) => !cancelled && setState((current) => (error ? { ...current, failed: true } : { rows: data, failed: false })))
      return () => {
        cancelled = true
      }
    }, [courier.id]),
  )
  return { documents: state.rows && toDocuments(state.rows, courier), failed: state.failed }
}
