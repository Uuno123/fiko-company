import { useState } from 'react'
import { INGREDIENT_TAG_GROUPS } from '../../../lib/ingredientTags.js'
import { Drawer, ErrorNote, Field, useConfirmTap } from '../../ui.jsx'
import { isChanged } from '../../forms.js'
import { centsToEuroInput, euroInputToCents } from '../../utils.js'
import ImageUploadField from '../../ImageUploadField.jsx'
import OptionGroups from './OptionGroups.jsx'

const DIET_GROUP = INGREDIENT_TAG_GROUPS.find((g) => g.label === 'Ruokavaliot')
const NEW_CATEGORY = '__new'

// Kesto millisekunteina: 0 = ei annettu, NaN = virheellinen (enintään 30 vrk).
function offerDurationMs(form) {
  const h = form.offerH.trim() === '' ? 0 : Number(form.offerH)
  const m = form.offerM.trim() === '' ? 0 : Number(form.offerM)
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || m < 0 || m > 59) return NaN
  const ms = (h * 60 + m) * 60_000
  return ms > 30 * 86_400_000 ? NaN : ms
}

// Tarjous (0072): price_cents = maksettava hinta, original_price_cents = normaali
// hinta. Lomakkeessa "price" on aina normaali hinta ja "offerPrice" uusi hinta.
function initialForm(item, defaultCategory) {
  const onOffer =
    item?.original_price_cents != null &&
    item.original_price_cents > item.price_cents &&
    (!item.offer_ends_at || new Date(item.offer_ends_at) > new Date())
  return {
    name: item?.name ?? '',
    description: item?.description ?? '',
    price: item ? centsToEuroInput(onOffer ? item.original_price_cents : item.price_cents) : '',
    offer: onOffer,
    offerPrice: onOffer ? centsToEuroInput(item.price_cents) : '',
    // Kesto tunteina ja minuutteina; olemassa olevan tarjouksen päättymisaika
    // näytetään erikseen, ja uusi kesto laskee päättymisen tallennushetkestä.
    offerH: '',
    offerM: '',
    offerEndsAt: onOffer ? (item.offer_ends_at ?? null) : null,
    category: item?.category ?? defaultCategory ?? '',
    image_url: item?.image_url ?? '',
    tags: item?.tags ?? [],
    is_available: item?.is_available ?? true,
  }
}

// Tuotteen lisäys ja muokkaus, yksinkertaistettu 12.12.2026: ylhäällä kuva, nimi,
// hinta ja kategoria; ruokavaliot ja valinnat avattavina riveinä. Ainesosat
// poistettu lomakkeesta (vanhat tagit säilyvät tallennuksessa).
// Myynnissä/loppu vaihdetaan listan kytkimestä. Tallentamattomia muutoksia ei
// voi hukata huomaamatta.
export default function ItemDrawer({ item, categories, defaultCategory, onClose, onSave, onDelete }) {
  const [saved] = useState(() => initialForm(item, defaultCategory))
  const [form, setForm] = useState(saved)
  const [errors, setErrors] = useState({})
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const [newCategory, setNewCategory] = useState(() => Boolean(saved.category) && !categories.includes(saved.category))
  const isNew = !item
  const dirty = isChanged(form, saved)
  const [confirmDelete, tapDelete] = useConfirmTap(() => onDelete())
  const [confirmClose, tapClose] = useConfirmTap(onClose, 4000)

  function set(field, value) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function toggleTag(tag) {
    set('tags', form.tags.includes(tag) ? form.tags.filter((t) => t !== tag) : [...form.tags, tag])
  }

  function requestClose() {
    // Tallentamattomat muutokset: ensimmäinen sulkeminen näyttää alapalkissa
    // huomautuksen, toinen sulkee (ei selaimen ilmoitusta).
    if (dirty) tapClose()
    else onClose()
  }

  async function submit() {
    const nextErrors = {}
    const priceCents = euroInputToCents(form.price)
    if (!form.name.trim()) nextErrors.name = 'Anna tuotteelle nimi'
    if (priceCents == null || priceCents < 0) nextErrors.price = 'Anna hinta euroina, esim. 12,90'
    const offerCents = form.offer ? euroInputToCents(form.offerPrice) : null
    if (form.offer && (offerCents == null || offerCents < 0)) nextErrors.offerPrice = 'Anna uusi hinta, esim. 9,90'
    else if (form.offer && priceCents != null && offerCents >= priceCents) nextErrors.offerPrice = 'Uuden hinnan pitää olla normaalia pienempi'
    const durationMs = offerDurationMs(form)
    if (form.offer && Number.isNaN(durationMs)) nextErrors.offerHours = 'Anna kesto numeroina, esim. 2 h 30 min'
    if (newCategory && !form.category.trim()) nextErrors.category = 'Anna uudelle kategorialle nimi'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    setSaveError('')
    const error = await onSave({
      name: form.name.trim(),
      description: form.description.trim() || null,
      price_cents: form.offer ? offerCents : priceCents,
      // Sarake vain kun tarjous on tai oli käytössä: ennen migraatiota 0072 sitä
      // ei ole, eikä se saa estää tavallista tallennusta.
      ...(form.offer || saved.offer
        ? {
            original_price_cents: form.offer ? priceCents : null,
            offer_ends_at: !form.offer
              ? null
              : durationMs
                ? new Date(Date.now() + durationMs).toISOString()
                : form.offerEndsAt,
          }
        : {}),
      category: form.category.trim() || 'Ruokalista',
      image_url: form.image_url.trim() || null,
      tags: form.tags,
      is_available: form.is_available,
    })
    setSaving(false)
    if (error) setSaveError('Tallennus epäonnistui. Tarkista yhteys ja yritä uudelleen.')
  }


  const normalCents = euroInputToCents(form.price)
  const newCents = euroInputToCents(form.offerPrice)
  const typedMs = offerDurationMs(form)
  const endsAt = typedMs > 0 ? new Date(Date.now() + typedMs) : form.offerEndsAt ? new Date(form.offerEndsAt) : null
  const offerEndsLabel = endsAt
    ? `päättyy ${endsAt.toLocaleDateString('fi-FI', { day: 'numeric', month: 'numeric' })} klo ${endsAt.toLocaleTimeString('fi-FI', { hour: '2-digit', minute: '2-digit' })}`
    : 'voimassa kunnes poistat'
  const offerPercent = normalCents && newCents != null && newCents < normalCents ? Math.round((1 - newCents / normalCents) * 100) : 0

  return (
    <Drawer
      title={isNew ? 'Uusi tuote' : 'Muokkaa tuotetta'}
      onClose={requestClose}
      footer={
        <>
          {confirmClose ? (
            <span className="pd-item-form__warn">Muutoksia ei ole tallennettu - sulje uudelleen hylätäksesi ne</span>
          ) : (
            !isNew && (
              <button type="button" className={`pd-item-form__delete${confirmDelete ? ' is-armed' : ''}`} onClick={tapDelete}>
                {confirmDelete ? 'Poista varmasti?' : 'Poista tuote'}
              </button>
            )
          )}
          <span className="pd-spacer" />
          <button type="button" className="pd-btn pd-btn--primary" onClick={submit} disabled={saving || (!isNew && !dirty)}>
            {saving ? 'Tallennetaan...' : isNew ? 'Lisää tuote' : 'Tallenna'}
          </button>
        </>
      }
    >
      <div className="pd-item-form pd-item-form--simple">
        <div className="pd-item-form__top">
          <ImageUploadField thumb kind="menu" maxSize={1200} value={form.image_url} onChange={(url) => set('image_url', url)} />
          <div className="pd-item-form__main">
            <Field label="Nimi" error={errors.name}>
              <input
                className="pd-input"
                autoFocus={isNew}
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                placeholder="Esim. Cheeseburger"
              />
            </Field>
            <div className="pd-offer">
              <Field label={form.offer ? 'Normaali hinta' : 'Hinta'} error={errors.price}>
                <div className="pd-price-input">
                  <input className="pd-input" inputMode="decimal" placeholder="12,90" value={form.price} onChange={(e) => set('price', e.target.value)} />
                  <span aria-hidden="true">€</span>
                </div>
              </Field>
              {form.offer && (
                <>
                <Field label="Uusi hinta" error={errors.offerPrice}>
                  <div className="pd-price-input pd-price-input--offer">
                    <input
                      className="pd-input"
                      inputMode="decimal"
                      placeholder="9,90"
                      autoFocus={!saved.offer}
                      value={form.offerPrice}
                      onChange={(e) => set('offerPrice', e.target.value)}
                    />
                    <span aria-hidden="true">€</span>
                  </div>
                </Field>
                <Field label="Kesto" error={errors.offerHours}>
                  <div className="pd-duration">
                    <div className="pd-price-input pd-price-input--hours">
                      <input
                        className="pd-input"
                        inputMode="numeric"
                        placeholder="0"
                        aria-label="Tunnit"
                        value={form.offerH}
                        onChange={(e) => set('offerH', e.target.value)}
                      />
                      <span aria-hidden="true">h</span>
                    </div>
                    <div className="pd-price-input pd-price-input--hours">
                      <input
                        className="pd-input"
                        inputMode="numeric"
                        placeholder="0"
                        aria-label="Minuutit"
                        value={form.offerM}
                        onChange={(e) => set('offerM', e.target.value)}
                      />
                      <span aria-hidden="true">min</span>
                    </div>
                  </div>
                </Field>
                </>
              )}
            </div>
            <div className="pd-offer__foot">
              {form.offer ? (
                <>
                  {offerPercent > 0 && <span className="pd-offer__pct">−{offerPercent} %</span>}
                  <span className="pd-offer__ends">{offerEndsLabel}</span>
                  <button type="button" className="pd-opt__link pd-opt__link--danger" onClick={() => set('offer', false)}>
                    Poista tarjous
                  </button>
                </>
              ) : (
                <button type="button" className="pd-opt__link" onClick={() => set('offer', true)}>
                  + Lisää tarjous
                </button>
              )}
            </div>
          </div>
        </div>

        <Field label="Kategoria" error={errors.category}>
          <select
            className="pd-select"
            value={newCategory ? NEW_CATEGORY : form.category}
            onChange={(e) => {
              if (e.target.value === NEW_CATEGORY) {
                setNewCategory(true)
                set('category', '')
              } else {
                setNewCategory(false)
                set('category', e.target.value)
              }
            }}
          >
            {categories.length === 0 && <option value="">Ruokalista</option>}
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value={NEW_CATEGORY}>+ Uusi kategoria…</option>
          </select>
          {newCategory && (
            <input
              className="pd-input pd-input--below"
              autoFocus
              placeholder="Uuden kategorian nimi, esim. Jälkiruoat"
              value={form.category}
              onChange={(e) => set('category', e.target.value)}
            />
          )}
        </Field>

        <Field label="Kuvaus (valinnainen)">
          <textarea
            className="pd-input pd-textarea"
            rows={2}
            placeholder="Esim. naudanlihapihvi, cheddar, suolakurkku"
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
          />
        </Field>

        <details className="pd-item-more">
          <summary>
            <span>Ruokavaliot</span>
            <span className="pd-muted">
              {form.tags.filter((t) => DIET_GROUP?.tags.includes(t)).join(', ') || 'Ei valittu'}
            </span>
          </summary>
          <div className="pd-chips">
            {DIET_GROUP?.tags.map((tag) => (
              <button key={tag} type="button" className={`pd-chip pd-chip--sm${form.tags.includes(tag) ? ' is-active' : ''}`} onClick={() => toggleTag(tag)}>
                {tag}
              </button>
            ))}
          </div>
        </details>

        {!isNew && (
          <details className="pd-item-more">
            <summary>
              <span>Koot ja lisätäytteet</span>
              <span className="pd-muted">Ei pakollinen</span>
            </summary>
            <OptionGroups menuItemId={item.id} />
          </details>
        )}

        <ErrorNote>{saveError}</ErrorNote>
      </div>
    </Drawer>
  )
}
