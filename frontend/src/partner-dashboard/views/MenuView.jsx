import { useMemo, useState } from 'react'
import { ImageOff, Pencil, Plus, Search, UtensilsCrossed } from 'lucide-react'
import { INGREDIENT_TAG_GROUPS } from '../../lib/ingredientTags.js'
import { useDashboard } from '../context.js'
import { useMenu } from '../hooks.js'
import { Badge, Card, EmptyState, ErrorNote, PageHeader, Segmented, Toggle } from '../ui.jsx'
import { formatPrice } from '../utils.js'
import ItemDrawer from './menu/ItemDrawer.jsx'
import CategoryOfferModal, { isOfferLive } from './menu/CategoryOfferModal.jsx'

const DIET_TAGS = INGREDIENT_TAG_GROUPS.find((g) => g.label === 'Ruokavaliot')?.tags ?? []
const DIET_SHORT = { Gluteeniton: 'G', Laktoositon: 'L', Maidoton: 'M', Vegaaninen: 'VE', Kasvis: 'K', Pähkinätön: 'PÄ' }

const FILTERS = [
  { value: 'all', label: 'Kaikki' },
  { value: 'soldout', label: 'Loppuneet' },
  { value: 'noimage', label: 'Ilman kuvaa' },
]

export default function MenuView() {
  const { restaurant, toast } = useDashboard()
  const menu = useMenu(restaurant.id)
  const [category, setCategory] = useState('all')
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)
  const [offerCategory, setOfferCategory] = useState(null)

  const categories = useMemo(
    () => [...new Set(menu.items.map((i) => i.category || 'Ruokalista'))].sort((a, b) => a.localeCompare(b, 'fi')),
    [menu.items],
  )

  const visibleItems = menu.items.filter((item) => {
    if (category !== 'all' && (item.category || 'Ruokalista') !== category) return false
    if (filter === 'soldout' && item.is_available !== false) return false
    if (filter === 'noimage' && item.image_url) return false
    const q = query.trim().toLowerCase()
    if (q && !`${item.name} ${item.description ?? ''}`.toLowerCase().includes(q)) return false
    return true
  })

  const grouped = categories
    .map((c) => ({ category: c, items: visibleItems.filter((i) => (i.category || 'Ruokalista') === c) }))
    .filter((g) => g.items.length > 0)

  async function toggleAvailable(item) {
    const next = item.is_available === false
    const error = await menu.updateItem(item.id, { is_available: next })
    toast(error ? 'Päivitys epäonnistui' : `${item.name}: ${next ? 'myynnissä' : 'loppu'}`, error ? 'error' : 'default')
  }

  async function save(fields) {
    const error = editing === 'new' ? await menu.createItem(fields) : await menu.updateItem(editing.id, fields)
    if (!error) {
      toast(editing === 'new' ? 'Tuote lisätty ruokalistalle' : 'Muutokset tallennettu')
      setEditing(null)
    }
    return error
  }

  async function remove() {
    const error = await menu.deleteItem(editing.id)
    if (error) toast('Poisto epäonnistui', 'error')
    else {
      toast('Tuote poistettu')
      setEditing(null)
    }
  }

  const itemsIn = (c) => menu.items.filter((i) => (i.category || 'Ruokalista') === c)

  async function applyCategoryOffer(changes) {
    let failed = 0
    for (const { id, ...fields } of changes) {
      if (await menu.updateItem(id, fields)) failed += 1
    }
    if (!failed) {
      toast(`Tarjous asetettu: ${offerCategory}`)
      setOfferCategory(null)
    }
    return failed
  }

  async function endCategoryOffer(c) {
    let failed = 0
    for (const item of itemsIn(c).filter(isOfferLive)) {
      if (await menu.updateItem(item.id, { price_cents: item.original_price_cents, original_price_cents: null, offer_ends_at: null })) failed += 1
    }
    toast(failed ? 'Tarjouksen poisto epäonnistui' : `Tarjous poistettu: ${c}`, failed ? 'error' : 'default')
  }

  const soldOutCount = menu.items.filter((i) => i.is_available === false).length

  return (
    <div className="pd-view">
      <PageHeader
        title="Ruokalista"
        description={`${menu.items.length} tuotetta · ${categories.length} kategoriaa${soldOutCount ? ` · ${soldOutCount} loppu` : ''}`}
        actions={
          <>
            <button type="button" className="pd-btn pd-btn--primary" onClick={() => setEditing('new')}>
              <Plus size={16} aria-hidden="true" /> Lisää tuote
            </button>
          </>
        }
      />

      <div className="pd-menu-layout">
        <nav className="pd-menu-cats" aria-label="Kategoriat">
          <button type="button" className={category === 'all' ? 'is-active' : ''} onClick={() => setCategory('all')}>
            Kaikki <span>{menu.items.length}</span>
          </button>
          {categories.map((c) => (
            <button key={c} type="button" className={category === c ? 'is-active' : ''} onClick={() => setCategory(c)}>
              {c} <span>{menu.items.filter((i) => (i.category || 'Ruokalista') === c).length}</span>
            </button>
          ))}
        </nav>

        <div className="pd-menu-main">
          <div className="pd-filters">
            <label className="pd-search">
              <Search size={17} aria-hidden="true" />
              <input type="search" placeholder="Hae tuotetta" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <Segmented label="Suodatus" value={filter} onChange={setFilter} options={FILTERS} />
          </div>
          {menu.items.length > 0 && (
            <p className="pd-help">
              <Pencil size={14} aria-hidden="true" /> Napauta tuotetta muokataksesi. Kytkimestä merkitset tuotteen loppuneeksi - muutos näkyy
              asiakkaille heti.
            </p>
          )}

          {menu.status === 'error' && <ErrorNote>Ruokalistaa ei voitu hakea. Tarkista yhteys.</ErrorNote>}
          {menu.status === 'loading' && <div className="pd-skeleton pd-skeleton--block" />}
          {menu.status === 'ready' && menu.items.length === 0 && (
            <Card>
              <EmptyState
                icon={UtensilsCrossed}
                title="Ruokalista on vielä tyhjä"
                text="Lisää ensimmäinen tuote - se näkyy asiakkaille heti."
                action={
                  <button type="button" className="pd-btn pd-btn--primary" onClick={() => setEditing('new')}>
                    <Plus size={16} aria-hidden="true" /> Lisää tuote
                  </button>
                }
              />
            </Card>
          )}
          {menu.status === 'ready' && menu.items.length > 0 && grouped.length === 0 && (
            <p className="pd-muted pd-pad">Ei tuotteita näillä ehdoilla.</p>
          )}

          {grouped.map((group) => (
            <Card
              key={group.category}
              title={group.category}
              subtitle={`${group.items.length} tuotetta`}
              padded={false}
              action={
                itemsIn(group.category).some(isOfferLive) ? (
                  <button type="button" className="pd-locked__ask" onClick={() => endCategoryOffer(group.category)}>
                    Poista tarjous
                  </button>
                ) : (
                  <button type="button" className="pd-locked__ask" onClick={() => setOfferCategory(group.category)}>
                    + Tarjous koko kategoriaan
                  </button>
                )
              }
            >
              <ul className="pd-items">
                {group.items.map((item) => {
                  const diets = (item.tags ?? []).filter((t) => DIET_TAGS.includes(t))
                  const available = item.is_available !== false
                  return (
                    <li key={item.id} className={`pd-item${available ? '' : ' is-soldout'}`}>
                      <button
                        type="button"
                        className="pd-item__main"
                        onClick={() => setEditing(item)}
                        aria-label={`Muokkaa: ${item.name}, ${formatPrice(item.price_cents)}`}
                      >
                        <span className="pd-item__thumb">
                          {item.image_url ? <img src={item.image_url} alt="" loading="lazy" /> : <ImageOff size={18} strokeWidth={1.5} aria-hidden="true" />}
                        </span>
                        <span className="pd-item__text">
                          <strong>
                            {item.name}
                            {!available && <Badge tone="danger">Loppu</Badge>}
                          </strong>
                          <span>{item.description || 'Ei kuvausta'}</span>
                          {diets.length > 0 && (
                            <span className="pd-item__diets">
                              {diets.map((d) => (
                                <abbr key={d} title={d}>
                                  {DIET_SHORT[d] ?? d}
                                </abbr>
                              ))}
                            </span>
                          )}
                        </span>
                        <span className="pd-item__price">
                          {formatPrice(item.price_cents)}
                          {isOfferLive(item) && <s>{formatPrice(item.original_price_cents)}</s>}
                        </span>
                        <span className="pd-item__edit" aria-hidden="true">
                          <Pencil size={14} strokeWidth={2} />
                          <span>Muokkaa</span>
                        </span>
                      </button>
                      <div className="pd-item__toggle">
                        <span className={`pd-item__state${available ? ' is-on' : ''}`}>{available ? 'Myynnissä' : 'Loppu'}</span>
                        <Toggle checked={available} label={`${item.name} myynnissä`} onChange={() => toggleAvailable(item)} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            </Card>
          ))}

        </div>
      </div>

      {editing && (
        <ItemDrawer
          key={editing === 'new' ? 'new' : editing.id}
          item={editing === 'new' ? null : editing}
          categories={categories}
          defaultCategory={category === 'all' ? categories[0] : category}
          onClose={() => setEditing(null)}
          onSave={save}
          onDelete={remove}
        />
      )}

      {offerCategory && (
        <CategoryOfferModal
          category={offerCategory}
          items={itemsIn(offerCategory)}
          onClose={() => setOfferCategory(null)}
          onApply={applyCategoryOffer}
        />
      )}
    </div>
  )
}
