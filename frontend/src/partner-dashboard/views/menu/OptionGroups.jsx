import { useEffect, useState } from 'react'
import { useDashboardApi } from '../../api.js'
import { ErrorNote, Segmented, useConfirmTap, useToast } from '../../ui.jsx'
import { centsToEuroInput, euroInputToCents } from '../../utils.js'

// Koot ja lisätäytteet, yksinkertaistettu 12.12.2026 (käyttäjä: "ihan vitun
// monimutkainen"): ryhmällä on vain nimi, valitaanko yksi vai useita, ja
// vaihtoehdot hintoineen. Yksi = pakollinen yksi valinta (koko, juoma),
// Useita = vapaaehtoiset lisätäytteet. Vanhat min/max/ilmaiset/oletus-arvot
// säilyvät ennallaan, ellei valintatapaa vaihdeta.
const TYPES = [
  { value: 'single', label: 'Yksi' },
  { value: 'multi', label: 'Useita' },
]

const TYPE_FIELDS = {
  single: { selection_type: 'single', min_selections: 1, max_selections: 1 },
  multi: { selection_type: 'multi', min_selections: 0, max_selections: null },
}

const blankOption = () => ({ id: null, name: '', price: '', is_default: false })

function toDraft(group) {
  const options = group.options.map((o) => ({
    id: o.id,
    name: o.name,
    price: o.price_delta_cents ? centsToEuroInput(o.price_delta_cents) : '',
    is_default: o.is_default,
  }))
  return { name: group.name, selection_type: group.selection_type, options: options.length ? options : [blankOption()] }
}

function GroupEditor({ group, onSaved, onDelete }) {
  const api = useDashboardApi()
  const toast = useToast()
  const [initial, setInitial] = useState(() => toDraft(group))
  const [draft, setDraft] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial)
  const [confirmDelete, tapDelete] = useConfirmTap(onDelete)

  useEffect(() => {
    const next = toDraft(group)
    setInitial(next)
    setDraft(next)
  }, [group])

  function setOption(index, field, value) {
    setDraft((d) => ({ ...d, options: d.options.map((o, i) => (i === index ? { ...o, [field]: value } : o)) }))
  }

  async function save() {
    if (!draft.name.trim()) return setError('Anna ryhmälle nimi')
    const options = []
    for (const option of draft.options) {
      if (!option.name.trim()) continue // tyhjät rivit jätetään pois
      const cents = euroInputToCents(option.price || '0')
      if (cents == null || cents < 0) return setError(`Tarkista hinta: ${option.name}`)
      options.push({ ...option, name: option.name.trim(), price_delta_cents: cents })
    }
    if (options.length === 0) return setError('Lisää vähintään yksi vaihtoehto')
    setSaving(true)
    setError('')
    try {
      const typeFields = draft.selection_type !== group.selection_type ? TYPE_FIELDS[draft.selection_type] : {}
      await api.saveOptionGroup(
        group.id,
        { name: draft.name.trim(), ...typeFields },
        options,
        group.options.map((o) => o.id),
      )
      toast('Tallennettu')
      await onSaved()
    } catch (err) {
      console.error('Valintaryhmän tallennus epäonnistui', err)
      setError('Tallennus epäonnistui. Yritä uudelleen.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="pd-opt">
      <div className="pd-opt__head">
        <input
          className="pd-input pd-opt__name"
          value={draft.name}
          placeholder="Ryhmän nimi, esim. Koko"
          aria-label="Ryhmän nimi"
          onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
        />
        <Segmented
          size="sm"
          value={draft.selection_type}
          onChange={(selection_type) => setDraft((d) => ({ ...d, selection_type }))}
          options={TYPES}
          label="Montako asiakas voi valita"
        />
      </div>
      <p className="pd-opt__hint">
        {draft.selection_type === 'single' ? 'Asiakas valitsee yhden.' : 'Asiakas voi valita useita tai ei yhtään.'}
      </p>

      <div className="pd-opt__rows">
        {draft.options.map((option, index) => (
          <div key={option.id ?? `new-${index}`} className="pd-opt__row">
            <input
              className="pd-input"
              placeholder={draft.selection_type === 'single' ? 'Esim. Iso' : 'Esim. Juusto'}
              value={option.name}
              aria-label="Vaihtoehto"
              onChange={(e) => setOption(index, 'name', e.target.value)}
            />
            <div className="pd-opt__price">
              <span aria-hidden="true">+</span>
              <input
                className="pd-input"
                inputMode="decimal"
                placeholder="0,00"
                value={option.price}
                aria-label={`${option.name || 'Vaihtoehdon'} lisähinta`}
                onChange={(e) => setOption(index, 'price', e.target.value)}
              />
              <span aria-hidden="true">€</span>
            </div>
            <button
              type="button"
              className="pd-opt__remove"
              aria-label={`Poista ${option.name || 'vaihtoehto'}`}
              onClick={() =>
                setDraft((d) => {
                  const rest = d.options.filter((_, i) => i !== index)
                  return { ...d, options: rest.length ? rest : [blankOption()] }
                })
              }
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <div className="pd-opt__foot">
        <button type="button" className="pd-opt__link" onClick={() => setDraft((d) => ({ ...d, options: [...d.options, blankOption()] }))}>
          + Lisää vaihtoehto
        </button>
        <span className="pd-spacer" />
        <button type="button" className={`pd-opt__link pd-opt__link--danger${confirmDelete ? ' is-armed' : ''}`} onClick={tapDelete}>
          {confirmDelete ? 'Poista varmasti?' : 'Poista ryhmä'}
        </button>
        {dirty && (
          <button type="button" className="pd-btn pd-btn--primary pd-btn--sm" onClick={save} disabled={saving}>
            {saving ? 'Tallennetaan...' : 'Tallenna valinnat'}
          </button>
        )}
      </div>
      <ErrorNote>{error}</ErrorNote>
    </div>
  )
}

export default function OptionGroups({ menuItemId }) {
  const api = useDashboardApi()
  const toast = useToast()
  const [groups, setGroups] = useState([])
  const [status, setStatus] = useState('loading')

  async function load() {
    try {
      setGroups(await api.fetchOptionGroups(menuItemId))
      setStatus('ready')
    } catch (error) {
      console.error('Valintaryhmien haku epäonnistui', error)
      setStatus('error')
    }
  }

  useEffect(() => {
    setStatus('loading')
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menuItemId])

  async function add(type) {
    try {
      await api.createOptionGroup(
        menuItemId,
        { name: type === 'single' ? 'Koko' : 'Lisätäytteet', ...TYPE_FIELDS[type], free_selections: 0 },
        [],
        groups.length,
      )
      await load()
    } catch (error) {
      console.error('Valintaryhmän lisäys epäonnistui', error)
      toast('Lisäys epäonnistui', 'error')
    }
  }

  async function remove(groupId) {
    try {
      await api.deleteOptionGroup(groupId)
      await load()
    } catch (error) {
      console.error('Valintaryhmän poisto epäonnistui', error)
      toast('Poisto epäonnistui', 'error')
    }
  }

  return (
    <div className="pd-opts">
      {status === 'loading' && <div className="pd-skeleton pd-skeleton--row" />}
      {status === 'error' && <ErrorNote>Valintoja ei voitu hakea.</ErrorNote>}
      {groups.map((group) => (
        <GroupEditor key={group.id} group={group} onSaved={load} onDelete={() => remove(group.id)} />
      ))}
      {status === 'ready' && groups.length === 0 && (
        <p className="pd-opt__hint">Ei pakollinen. Lisää vain, jos tuotteella on esim. kokoja tai lisätäytteitä.</p>
      )}
      {status === 'ready' && (
        <div className="pd-opts__add">
          <button type="button" className="pd-locked__ask" onClick={() => add('single')}>
            + Koko tai muu valinta
          </button>
          <button type="button" className="pd-locked__ask" onClick={() => add('multi')}>
            + Lisätäytteet
          </button>
        </div>
      )}
    </div>
  )
}
