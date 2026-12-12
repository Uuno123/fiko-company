import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useDashboardApi } from '../api.js'
import { useChangeRequests } from '../changeRequests.js'
import { useDashboard } from '../context.js'
import { playChime, unlockAudio } from '../hooks.js'
import { Card, ErrorNote, Field, SaveBar, Segmented, Toggle } from '../ui.jsx'
import { isChanged, useUnsavedWarning } from '../forms.js'
import { centsToEuroInput, euroInputToCents } from '../utils.js'
import { restaurantPlan } from '../utils.js'
import ChangeRequestDrawer, { LockedField } from './settings/ChangeRequestDrawer.jsx'
import CompanyTab from './settings/CompanyTab.jsx'

// Vain toimivat osiot (käyttäjä: turhat osiot pois). Kuljetusmaksun ja
// -alueen päättää delivo, joten ravintolalla ei ole toimitusasetuksia.
const TABS = [
  { value: 'restaurant', label: 'Ravintola' },
  { value: 'company', label: 'Yritys ja dokumentit' },
  { value: 'device', label: 'Tilauslaite' },
]

function restaurantForm(restaurant) {
  return {
    category: restaurant.category ?? '',
    // Oma kuljetus (0075)
    self_delivery: Boolean(restaurant.self_delivery),
    self_delivery_fee: centsToEuroInput(restaurant.self_delivery_fee_cents ?? 0),
    self_delivery_radius_km: String(restaurant.self_delivery_radius_km ?? 5).replace('.', ','),
    self_delivery_minutes: String(restaurant.self_delivery_minutes ?? 40),
  }
}

// Nimi, osoite ja kaupunki ovat lukittuja (muutos pyynnöllä ja dokumentilla,
// migraatio 0055). Kategoria tallentuu alareunan palkista. Kansikuvaa ja logoa
// ravintola ei saa itse päättää (käyttäjä 12.12.2026) - Bidrop asettaa ne.
function RestaurantTab({ changes, onRequest }) {
  const { restaurant, patchRestaurant, toast } = useDashboard()
  const api = useDashboardApi()
  const [categories, setCategories] = useState([])
  const [saved, setSaved] = useState(() => restaurantForm(restaurant))
  const [form, setForm] = useState(saved)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (field, value) => setForm((f) => ({ ...f, [field]: value }))
  const dirty = isChanged(form, saved)
  useUnsavedWarning(dirty)

  function discard() {
    setForm(saved)
    setError('')
  }

  useEffect(() => {
    api
      .fetchPlatformCategories()
      .then(setCategories)
      .catch(() => setCategories([]))
  }, [api])

  async function save() {
    setError('')
    const fields = { category: form.category.trim() }
    const deliveryKeys = ['self_delivery', 'self_delivery_fee', 'self_delivery_radius_km', 'self_delivery_minutes']
    // Toimitusasetukset vain muuttuessa: ennen migraatiota 0075 sarakkeita ei ole.
    if (deliveryKeys.some((k) => form[k] !== saved[k])) {
      const fee = euroInputToCents(form.self_delivery_fee || '0')
      const radius = Number(form.self_delivery_radius_km.replace(',', '.'))
      const minutes = Number(form.self_delivery_minutes)
      if (fee == null || fee < 0 || fee > 2000) return setError('Kuljetusmaksu 0–20 €')
      if (!(radius > 0 && radius <= 50)) return setError('Toimitusalue 0,5–50 km')
      if (!Number.isInteger(minutes) || minutes < 10 || minutes > 180) return setError('Toimitusaika 10–180 min')
      Object.assign(fields, {
        self_delivery: form.self_delivery,
        self_delivery_fee_cents: fee,
        self_delivery_radius_km: radius,
        self_delivery_minutes: minutes,
      })
    }
    setSaving(true)
    const err = await patchRestaurant(fields)
    setSaving(false)
    if (err) setError('Tallennus epäonnistui. Yritä uudelleen.')
    else {
      setSaved(form)
      toast('Ravintolan tiedot tallennettu')
    }
  }

  return (
    <>
      <div className="pd-set__cols">
        <Card title="Perustiedot">
          {['name', 'address', 'city'].map((field) => (
            <LockedField
              key={field}
              field={field}
              value={restaurant[field]}
              pending={changes.pendingFor(field)}
              rejected={changes.rejectedFor(field)}
              onRequest={() => onRequest(field)}
            />
          ))}
          <p className="pd-muted pd-locked-note">
            Nimi, osoite ja kaupunki muuttuvat Bidropin hyväksynnällä.
          </p>
          <Field label="Kategoria" hint="Missä kategoriassa ravintolasi näkyy etusivulla ja haussa.">
            <select className="pd-select" value={form.category} onChange={(e) => set('category', e.target.value)}>
              {[...new Set([form.category, ...categories].filter(Boolean))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </Field>
          <ErrorNote>{error}</ErrorNote>
        </Card>

        <Card title="Toimitus">
          <div className="pd-form-row">
            <div>
              <strong>Hoidamme kuljetukset itse</strong>
              <p className="pd-muted">
                {form.self_delivery
                  ? 'Omat kuljettajasi toimittavat tilaukset. Bidropin kuljettajia ei kutsuta.'
                  : 'Bidropin kuljettajat toimittavat tilaukset.'}
              </p>
            </div>
            <Toggle checked={form.self_delivery} label="Hoidamme kuljetukset itse" onChange={(v) => set('self_delivery', v)} />
          </div>
          {form.self_delivery && (
            <div className="pd-selfdel">
              <label>
                <span>Kuljetusmaksu</span>
                <div className="pd-price-input">
                  <input className="pd-input" inputMode="decimal" placeholder="0,00" value={form.self_delivery_fee} onChange={(e) => set('self_delivery_fee', e.target.value)} />
                  <span aria-hidden="true">€</span>
                </div>
              </label>
              <label>
                <span>Toimitusalue</span>
                <div className="pd-price-input">
                  <input className="pd-input" inputMode="decimal" value={form.self_delivery_radius_km} onChange={(e) => set('self_delivery_radius_km', e.target.value)} />
                  <span aria-hidden="true">km</span>
                </div>
              </label>
              <label>
                <span>Toimitusaika</span>
                <div className="pd-price-input">
                  <input className="pd-input" inputMode="numeric" value={form.self_delivery_minutes} onChange={(e) => set('self_delivery_minutes', e.target.value)} />
                  <span aria-hidden="true">min</span>
                </div>
              </label>
            </div>
          )}
        </Card>
      </div>
      <SaveBar sticky dirty={dirty} saving={saving} onSave={save} onDiscard={discard} />
    </>
  )
}

// Tilauslaite: kaikki asetukset koskevat vain tätä laitetta (äänimerkki,
// näyttö päällä, koko näyttö) - sekä ohje kojelaudan asentamiseen sovellukseksi.
function DeviceTab() {
  const { settings, updateSettings, wakeLockActive } = useDashboard()
  const wakeSupported = 'wakeLock' in navigator
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement))

  useEffect(() => {
    const handle = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', handle)
    return () => document.removeEventListener('fullscreenchange', handle)
  }, [])

  return (
    <div className="pd-set__cols">
      <div className="pd-stack">
        <Card title="Äänimerkki uusista tilauksista" subtitle="Soi 4 sekunnin välein, kunnes uusi tilaus on hyväksytty">
          <div className="pd-form-row">
            <div>
              <strong>Uusien tilausten ääni</strong>
              <p className="pd-muted">Asetus koskee vain tätä laitetta</p>
            </div>
            <Toggle checked={settings.sound} label="Uusien tilausten ääni" onChange={(sound) => updateSettings({ sound })} />
          </div>
          <Field label={`Äänenvoimakkuus ${Math.round(settings.volume * 100)} %`}>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.05"
              className="pd-range"
              value={settings.volume}
              onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
            />
          </Field>
          <button
            type="button"
            className="pd-btn pd-btn--secondary"
            onClick={() => {
              unlockAudio()
              playChime(settings.volume)
            }}
          >
            Soita testiääni
          </button>
        </Card>
        <Card title="Näyttö" subtitle="Asetukset koskevat vain tätä laitetta">
          <div className="pd-form-row">
            <div>
              <strong>
                Näyttö pysyy päällä
              </strong>
              <p className="pd-muted">
                {!wakeSupported
                  ? 'Selain ei tue tätä - säädä laitteen näytön aikakatkaisu asetuksista.'
                  : wakeLockActive
                    ? 'Päällä - näyttö ei sammu kojelaudan ollessa auki.'
                    : 'Estää näytön sammumisen, jottei tilauksia jää huomaamatta.'}
              </p>
            </div>
            <Toggle checked={settings.wakeLock} disabled={!wakeSupported} label="Näyttö pysyy päällä" onChange={(wakeLock) => updateSettings({ wakeLock })} />
          </div>
          <div className="pd-form-row">
            <div>
              <strong>
                Koko näytön tila
              </strong>
              <p className="pd-muted">Piilottaa selaimen palkit keittiön laitteella.</p>
            </div>
            <button
              type="button"
              className="pd-btn pd-btn--secondary pd-btn--sm"
              onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())}
            >
              {fullscreen ? 'Poistu' : 'Koko näyttö'}
            </button>
          </div>
        </Card>
      </div>
      <Card title="Asenna sovellukseksi">
        <div className="pd-install">
          <div>
            <strong>iPad tai iPhone (Safari)</strong>
            <p className="pd-muted">Jaa-painike → Lisää Koti-valikkoon</p>
          </div>
        </div>
        <div className="pd-install">
          <div>
            <strong>Android (Chrome)</strong>
            <p className="pd-muted">Valikko ⋮ → Asenna sovellus</p>
          </div>
        </div>
        <p className="pd-muted">Kojelauta avautuu silloin omana sovelluksenaan ilman selaimen palkkeja.</p>
      </Card>
    </div>
  )
}

export default function SettingsView() {
  const { restaurant, toast } = useDashboard()
  // ?osio=yritys avaa suoraan yritystiedot (linkki Talous-sivulta).
  const [params] = useSearchParams()
  const [tab, setTab] = useState(() => (params.get('osio') === 'yritys' ? 'company' : 'restaurant'))
  const changes = useChangeRequests(restaurant.id)
  const [requestField, setRequestField] = useState(null)

  async function submitChange(payload) {
    const { attachmentFailed } = await changes.submit(payload)
    setRequestField(null)
    toast(
      attachmentFailed
        ? 'Pyyntö lähetettiin, mutta liitteen lataus epäonnistui - lisää liite Yritys ja dokumentit -välilehdeltä'
        : 'Muutospyyntö lähetetty - Bidrop käsittelee sen yleensä 1–2 arkipäivässä',
      attachmentFailed ? 'error' : 'default',
    )
  }

  return (
    <div className="pd-view pd-set">
      <div className="pd-tabs">
        <Segmented value={tab} onChange={setTab} options={TABS} label="Asetusten osiot" />
      </div>
      {tab === 'restaurant' && <RestaurantTab changes={changes} onRequest={setRequestField} />}
      {tab === 'company' && <CompanyTab changes={changes} onRequest={setRequestField} />}
      {tab === 'device' && <DeviceTab />}

      {requestField && (
        <ChangeRequestDrawer
          field={requestField}
          currentValue={requestField === 'plan' ? restaurantPlan(restaurant).key : restaurant[requestField]}
          onClose={() => setRequestField(null)}
          onSubmit={submitChange}
        />
      )}
    </div>
  )
}
