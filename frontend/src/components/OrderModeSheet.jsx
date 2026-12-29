import BottomSheet from './BottomSheet.jsx'
import { ORDER_MODES, useOrderMode } from '../lib/orderMode.js'

// Toimitus vai nouto: alhaalta nouseva valinta. Sama etusivulla, hakusivulla ja
// ravintolasivulla ja kassalla. times: { delivery, pickup } näyttää ajan nimen
// perässä, onSelect kertoo valinnan sivulle, jolla on oma tilansa (kassa).
export default function OrderModeSheet({ times = {}, onSelect, onClose }) {
  const [orderMode, changeOrderMode] = useOrderMode()
  return (
    <BottomSheet compact onClose={onClose} labelledBy="mode-sheet-title">
      {(close) => (
        <div className="mode-sheet">
          <h2 id="mode-sheet-title">Miten haluat tilata?</h2>
          <div className="mode-sheet__list" role="radiogroup" aria-labelledby="mode-sheet-title">
            {ORDER_MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                role="radio"
                aria-checked={orderMode === mode.value}
                className={`mode-sheet__opt${orderMode === mode.value ? ' is-active' : ''}`}
                onClick={() => {
                  changeOrderMode(mode.value)
                  onSelect?.(mode.value)
                  close()
                }}
              >
                <span className="mode-sheet__text">
                  <span className="mode-sheet__label">{[mode.label, times[mode.value]].filter(Boolean).join(' ')}</span>
                  <span className="mode-sheet__note">{mode.note}</span>
                </span>
                <span className="mode-sheet__radio" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}
    </BottomSheet>
  )
}
