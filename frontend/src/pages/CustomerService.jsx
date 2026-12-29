import { ChevronDown } from 'lucide-react'
import SettingsLayout from '../components/SettingsLayout.jsx'
import { COMPANY } from '../lib/company.js'
import './Settings.css'
import './CustomerService.css'

// Asiakaspalvelu (käyttäjä 29.12.2026) entisten "Ota yhteyttä"- ja "Virheen
// sattuessa" -kohtien tilalla: yleisimmät asiat vastauksineen ja viesti
// sähköpostilla. Vastaukset noudattavat tilauksen sääntöjä: tilausta ei voi
// perua, ja kortilta veloitetaan vasta, kun ravintola ottaa tilauksen (0058).
const TOPICS = [
  {
    title: 'Tilaus on myöhässä',
    text: 'Näet kuljettajan paikan ja arvioidun ajan tilauksen seurannasta. Jos arvio on ylittynyt selvästi, lähetä meille viesti.',
  },
  {
    title: 'Tilauksesta puuttuu jotain',
    text: 'Lähetä meille tilausnumero ja kerro, mitä puuttui tai oli väärin. Kuva auttaa. Tilausnumeron löydät kohdasta Tilaukset.',
  },
  {
    title: 'Voinko perua tilauksen?',
    text: 'Tehtyä tilausta ei voi perua. Jos kuljettajaa ei löydy tai ravintola ei ota tilausta vastaan, sinua ei veloiteta.',
  },
  {
    title: 'Milloin kortiltani veloitetaan?',
    text: 'Summa varataan kortilta, kun tilaat, ja veloitetaan, kun ravintola ottaa tilauksen vastaan. Jos tilaus ei toteudu, varaus vapautuu.',
  },
  {
    title: 'Mistä toimituksen hinta tulee?',
    text: 'Kuljettajat tarjoavat hintansa maksun jälkeen, ja sinä valitset. Voit myös ehdottaa omaa hintaa.',
  },
]

export default function CustomerService() {
  return (
    <SettingsLayout title="Asiakaspalvelu">
      <div className="support-topics">
        {TOPICS.map(({ title, text }) => (
          <details key={title} name="support" className="support-topic">
            <summary>
              {title}
              <ChevronDown size={18} strokeWidth={2} aria-hidden="true" />
            </summary>
            <p>{text}</p>
          </details>
        ))}
      </div>

      <div className="support-contact">
        <a href={`mailto:${COMPANY.email}?subject=Asiakaspalvelu`}>Lähetä viesti</a>
        <p>{COMPANY.email}</p>
      </div>
    </SettingsLayout>
  )
}
