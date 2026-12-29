import { useCallback, useState } from 'react'
import { useFocusEffect } from 'expo-router'
import { billingName, BILLING, vehicleName, VEHICLES } from './profile'
import { useSession } from './session'
import { supabase } from './supabase'

// Omien tietojen muuttaminen. Puhelinnumeron kuljettaja vaihtaa itse. Muut tiedot ovat
// muutospyyntöjä, jotka Bidrop tarkistaa (0051): vanha tieto on voimassa siihen asti.

const compact = (value) => value.replace(/\s/g, '').toUpperCase()

// Tilinumeron tarkiste: maatunnus loppuun, kirjaimet luvuiksi ja jakojäännös 97:stä.
function isIban(value) {
  const iban = compact(value)
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban) || (iban.startsWith('FI') && iban.length !== 18)) return false
  const digits = (iban.slice(4) + iban.slice(0, 4)).replace(/[A-Z]/g, (letter) => letter.charCodeAt(0) - 55)
  return [...digits].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1
}

function isBusinessId(value) {
  const match = value.trim().match(/^(\d{7})-(\d)$/)
  if (!match) return false
  const rest = [7, 9, 10, 5, 8, 4, 2].reduce((sum, weight, index) => sum + weight * Number(match[1][index]), 0) % 11
  return rest !== 1 && Number(match[2]) === (rest ? 11 - rest : 0)
}

// title: rivin ja sivun nimi. options: valinta tekstikentän sijaan. clean: tallennettava
// muoto. isValid ja hint: milloin arvo kelpaa ja mitä muuten sanotaan. proof: dokumentti,
// jonka muutos tarvitsee.
export const FIELDS = {
  phone: {
    title: 'Puhelinnumero',
    direct: true,
    input: { keyboardType: 'phone-pad', autoComplete: 'tel', textContentType: 'telephoneNumber' },
    clean: (value) => value.replace(/[^\d+]/g, ''),
    isValid: (value) => /^(\+\d{8,15}|0\d{6,11})$/.test(value.replace(/[\s()-]/g, '')),
    hint: 'Tarkista puhelinnumero.',
  },
  name: { title: 'Koko nimi', input: { autoCapitalize: 'words', autoComplete: 'name' }, isValid: (value) => /\S+\s+\S+/.test(value.trim()), hint: 'Kirjoita etu- ja sukunimi.' },
  email: { title: 'Sähköposti', input: { keyboardType: 'email-address', autoComplete: 'email' }, clean: (value) => value.trim().toLowerCase(), isValid: (value) => /^\S+@\S+\.\S{2,}$/.test(value.trim()), hint: 'Tarkista sähköposti.' },
  vehicle: { title: 'Kulkuneuvo', options: VEHICLES, show: (value) => vehicleName({ vehicle: value }), proof: (value) => ['car', 'scooter'].includes(value) && 'Tarvitset myös hyväksytyn ajokortin.' },
  billing_method: { title: 'Laskutustapa', options: BILLING, show: (value) => billingName({ billing_method: value }), proof: (value) => value === 'own_company' && 'Tarvitset myös todisteen tilinumerosta.' },
  business_id: { title: 'Y-tunnus', input: { keyboardType: 'numbers-and-punctuation', placeholder: '1234567-8' }, isValid: isBusinessId, hint: 'Tarkista Y-tunnus.' },
  // Vanhaa tilinumeroa ei näytetä kokonaan, joten kenttä alkaa tyhjänä.
  iban: { title: 'Tilinumero', secret: true, input: { autoCapitalize: 'characters', placeholder: 'FI00 0000 0000 0000 00' }, clean: compact, isValid: isIban, hint: 'Tarkista tilinumero.', show: (value) => `päättyy ${value.slice(-4)}`, proof: () => 'Tarvitset myös todisteen tilinumerosta.' },
}

// Kentän avoin tai viimeksi hylätty muutos: { pending, text } tai null.
function changeOf(rows, field) {
  const latest = rows?.find((row) => row.field === field)
  const show = FIELDS[field].show ?? ((value) => value)
  if (latest?.status === 'pending') return { pending: true, text: `Tarkistettavana: ${show(latest.new_value)}` }
  if (latest?.status === 'rejected') return { pending: false, text: ['Muutos hylättiin', latest.admin_note?.trim()].filter(Boolean).join(': ') }
  return null
}

// Pyynnöt haetaan aina, kun sivu avataan. Samalla haetaan omat tiedot: hyväksytty muutos näkyy heti.
export function useChanges() {
  const { courier, refresh } = useSession()
  const [rows, setRows] = useState(null)
  useFocusEffect(
    useCallback(() => {
      let cancelled = false
      refresh()
      supabase
        .from('courier_change_requests')
        .select('field, new_value, status, admin_note')
        .eq('courier_id', courier.id)
        .order('created_at', { ascending: false })
        .limit(50)
        .then(({ data }) => !cancelled && data && setRows(data))
      return () => {
        cancelled = true
      }
      // refresh on joka piirrolla uusi funktio.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courier.id]),
  )
  return (field) => changeOf(rows, field)
}

// Palauttaa virheen tekstin, tai null kun tallennus onnistui.
export async function saveChange(courier, field, value) {
  const { direct, clean = (text) => text.trim() } = FIELDS[field]
  const next = clean(value)
  const { data, error } = direct
    ? await supabase.from('couriers').update({ [field]: next }).eq('id', courier.id).select('id')
    : await supabase.from('courier_change_requests').insert({ courier_id: courier.id, field, new_value: next })
  if (!error && (!direct || data.length)) return null
  if (error?.code === '23505') return 'Edellinen muutos on vielä tarkistettavana.'
  if (error?.message?.includes('same_value')) return 'Tämä tieto on jo voimassa.'
  return 'Tallennus ei onnistunut. Tarkista netti ja yritä uudelleen.'
}
