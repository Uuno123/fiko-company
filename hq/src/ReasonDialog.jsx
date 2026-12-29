import { useEffect, useRef, useState } from 'react'
import './Part.css'

// Kysyy syyn ennen hylkäämistä tai estämistä. note: huomautus otsikon alla.
export default function ReasonDialog({ title, note, action, onClose, onSave }) {
  const dialog = useRef(null)
  const [reason, setReason] = useState('')
  useEffect(() => {
    if (!dialog.current.open) dialog.current.showModal()
  }, [])
  return (
    <dialog ref={dialog} className="reason" aria-labelledby="reason-title" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSave(reason.trim())
        }}
      >
        <h2 id="reason-title">{title}</h2>
        {note && <p>{note}</p>}
        <textarea autoFocus aria-label="Syy" placeholder="Kirjoita syy lyhyesti" value={reason} onChange={(event) => setReason(event.target.value)} />
        <div>
          <button type="button" className="button" onClick={() => dialog.current.close()}>
            Peruuta
          </button>
          <button type="submit" className="button button--main" disabled={!reason.trim()}>
            {action}
          </button>
        </div>
      </form>
    </dialog>
  )
}
