import { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AuthProvider } from './lib/AuthContext.jsx'
import { CartProvider } from './lib/CartContext.jsx'
import { PartnerAuthProvider } from './lib/PartnerAuthContext.jsx'
import PartnerRoute from './components/PartnerRoute.jsx'
import ActiveOrderBubble from './components/ActiveOrderBubble.jsx'
import ReviewPrompt from './components/ReviewPrompt.jsx'
import CookieConsent from './components/CookieConsent.jsx'
import AddressGate from './components/AddressGate.jsx'
import BottomSheet from './components/BottomSheet.jsx'
import AuthFullscreen from './components/AuthFullscreen.jsx'
import { useIsMobile } from './lib/useIsMobile.js'
import DelivoLogo from './components/DelivoLogo.jsx'
import Home from './pages/Home.jsx'
import { HOME_BOXES_EMOJIS_PATH, HOME_BOXES_PATH, HOME_EMOJIS_PATH } from './lib/homeTrial.js'
import SearchResults from './pages/SearchResults.jsx'
import RestaurantPage from './pages/RestaurantPage.jsx'
// Vanha CategoryPage korvattu listasivulla (11.12.2026), tiedosto jätetty talteen.
import CategoryRedirect from './components/CategoryRedirect.jsx'
import Cart from './pages/Cart.jsx'
import Register from './pages/Register.jsx'
import RegisterAddress from './pages/RegisterAddress.jsx'
import { REGISTER_ADDRESS_PATH } from './lib/customerAddress.js'
import Login from './pages/Login.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import Settings from './pages/Settings.jsx'
import SettingsProfile from './pages/SettingsProfile.jsx'
import SettingsPassword from './pages/SettingsPassword.jsx'
import SettingsPayments from './pages/SettingsPayments.jsx'
import SettingsNotifications from './pages/SettingsNotifications.jsx'
import CustomerService from './pages/CustomerService.jsx'
import OrderHistory from './pages/OrderHistory.jsx'
import OrderDetail from './pages/OrderDetail.jsx'
import PartnerLogin from './pages/PartnerLogin.jsx'
import PartnerDashboard from './partner-dashboard/PartnerDashboard.jsx'
import PreviewDashboard from './pages/__PreviewDashboard.jsx'
import PreviewAccount from './pages/__PreviewAccount.jsx'
import PreviewCart from './pages/__PreviewCart.jsx'
import PreviewTracking from './pages/__PreviewTracking.jsx'
import PreviewBids from './pages/__PreviewBids.jsx'
import PreviewRegister from './pages/__PreviewRegister.jsx'
import FloatingCart from './components/FloatingCart.jsx'
import './phoneElegant.css'

// React Router ei nollaa vieritystä sivunvaihdossa - ilman tätä esim. ravintolan sivulle
// PALATESSA (selaimen takaisin-painike tms.) sivu renderöityy edelliseen vieritysasentoon,
// jolloin Header luulee heti olevansa "scrollattu" ja näyttää tumman/kiinteän taustan sen
// läpinäkyvän hero-tilan sijaan. Kirjautumispaneelin avaaminen ja sulkeminen ei vaihda
// taustalla näkyvää sivua, joten se ei vieritä.
function ScrollToTop({ pathname }) {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

const HOME_LOCATION = { pathname: '/ravintolat', search: '', hash: '', state: null, key: 'auth-home' }
const AUTH_PATHS = ['/login', '/register']
// Sama raja kuin BottomSheet.css:ssä.

// Työpöydällä kirjautuminen ja rekisteröinti ovat omia sivujaan.
function AuthPage({ children }) {
  return (
    <div className="page">
      <main className="auth-page auth-page--full-height">{children}</main>
    </div>
  )
}

// /login ja /register ovat paneeli sen sivun päällä, jolta kirjautumaan
// lähdettiin: puhelimella alhaalta liukuva (käyttäjän pyyntö 23.10.2026),
// työpöydällä keskitetty ponnahdusikkuna Bidrop-logon kanssa (30.10.2026). Taustalla pysyy viimeisin muu sivu; jos
// paneeli avattiin suoraan osoitteesta (esim. sähköpostin vahvistuslinkki) tai
// sivu vaatii kirjautumisen (state.overHome, muuten se ohjaisi taas tänne),
// taustalla on etusivu. Puhelimen takaisin-ele sulkee paneelin, koska se on oma
// historiamerkintänsä. Kirjautumisesta rekisteröintiin vaihdetaan samassa
// paneelissa (replace).
function AppRoutes() {
  const location = useLocation()
  const navigate = useNavigate()
  const isAuth = AUTH_PATHS.includes(location.pathname)
  const isSheet = isAuth
  // Puhelimella koko näyttö, työpöydällä keskitetty ikkuna (22.12.2026).
  const isPhone = useIsMobile('(max-width: 639px)')
  const [lastPage, setLastPage] = useState(isAuth ? null : location)
  if (!isAuth && lastPage !== location) setLastPage(location)
  const overPage = isSheet && lastPage != null && !location.state?.overHome && window.history.state?.idx > 0
  const pageLocation = isSheet ? (overPage ? lastPage : HOME_LOCATION) : location

  function closeSheet() {
    if (overPage) navigate(-1)
    else navigate('/ravintolat', { replace: true })
  }

  // Kirjautumisen jälkeen takaisin sivulle, jonka päällä paneeli oli.
  function finishLogin(redirectTo) {
    if (overPage) navigate(-1)
    else navigate(redirectTo, { replace: true })
  }

  const authContent = location.pathname === '/login' ? <Login onDone={finishLogin} /> : <Register />

  return (
    <>
      <ScrollToTop pathname={pageLocation.pathname} />
      <Routes location={pageLocation}>
        {/* Yleissivu poistettu (käyttäjä 26.12.2026): juuri vie suoraan ravintoloihin.
            Osoitteen loppuosa säilyy, jotta kirjautumis- ja kampanjalinkit toimivat. */}
        <Route path="/" element={<Navigate to={{ pathname: '/ravintolat', search: location.search, hash: location.hash }} replace />} />
        <Route path="/ravintolat" element={<Home />} />
        {/* Etusivun kokeiluversiot omissa osoitteissaan (lib/homeTrial.js). */}
        <Route path={HOME_BOXES_PATH} element={<Home />} />
        <Route path={HOME_EMOJIS_PATH} element={<Home />} />
        <Route path={HOME_BOXES_EMOJIS_PATH} element={<Home />} />
        {/* Jaettu demolinkki: demo 2A on nyt etusivu (24.12.2026). */}
        <Route path="/demo2a" element={<Navigate to="/ravintolat" replace />} />
        <Route path="/haku" element={<SearchResults />} />
        <Route path="/ravintola/:id" element={<RestaurantPage />} />
        <Route path="/kategoria/:slug" element={<CategoryRedirect />} />
        <Route path="/ostoskori" element={<Cart />} />
        <Route path="/login" element={<AuthPage>{authContent}</AuthPage>} />
        <Route path="/register" element={<AuthPage>{authContent}</AuthPage>} />
        {/* Rekisteröitymisen osoitevaihe omana sivunaan myös puhelimella (ei paneelissa). */}
        <Route path={REGISTER_ADDRESS_PATH} element={<RegisterAddress />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/asetukset" element={<Settings />} />
        <Route path="/asetukset/tiedot" element={<SettingsProfile />} />
        {/* Toimitusosoite muokataan nyt Omien tietojen ikkunassa. */}
        <Route path="/asetukset/osoite" element={<Navigate to="/asetukset/tiedot" replace />} />
        <Route path="/asetukset/salasana" element={<SettingsPassword />} />
        <Route path="/asetukset/maksutavat" element={<SettingsPayments />} />
        <Route path="/asetukset/ilmoitukset" element={<SettingsNotifications />} />
        <Route path="/asetukset/asiakaspalvelu" element={<CustomerService />} />
        <Route path="/omat-tilaukset" element={<OrderHistory />} />
        <Route path="/omat-tilaukset/:id" element={<OrderDetail />} />
        <Route path="/__preview-account" element={<PreviewAccount />} />
        <Route path="/__preview-cart" element={<PreviewCart />} />
        <Route path="/__preview-tracking" element={<PreviewTracking />} />
        <Route path="/__preview-bids" element={<PreviewBids />} />
        <Route path="/__preview-register" element={<PreviewRegister />} />

        <Route
          element={
            <PartnerAuthProvider>
              <Outlet />
            </PartnerAuthProvider>
          }
        >
          <Route path="/__preview-dashboard/*" element={<PreviewDashboard />} />
          {/* Kumppani- ja kuljettajasivut poistettu 14.12.2026 (ei hyväksytty):
              vanhat osoitteet etusivulle. */}
          <Route path="/kumppanina/*" element={<Navigate to="/" replace />} />
          <Route path="/kumppani/kirjaudu" element={<PartnerLogin />} />
          <Route path="/kumppani/rekisteroidy" element={<Navigate to="/" replace />} />
          <Route path="/kumppani/kuljettajaksi" element={<Navigate to="/" replace />} />
          <Route
            path="/kumppani/dashboard/*"
            element={
              <PartnerRoute>
                <PartnerDashboard />
              </PartnerRoute>
            }
          />
        </Route>
      </Routes>
      {isSheet && isPhone && <AuthFullscreen onClose={closeSheet}>{authContent}</AuthFullscreen>}
      {isSheet && !isPhone && (
        <BottomSheet onClose={closeSheet} labelledBy="auth-title">
          {/* Logo vain työpöydän ponnahdusikkunassa (index.css). */}
          <div className="auth-sheet-logo">
            <DelivoLogo />
          </div>
          {authContent}
        </BottomSheet>
      )}
    </>
  )
}

function App() {
  useEffect(() => {
    // Sivulla ei ole yhtään laillista syytä koko dokumentin vaakavieritykselle -
    // kaikki vaakasuunnassa vierivät rivit (kategoriat, lisäostosuositukset...) ovat
    // omia overflow-x:auto -säiliöitään. Silti esim. Stripen Link-integraatio
    // maksuvaiheessa asentaa oman kelluvan ikkunansa suoraan <body>:n alle, sivun
    // React-puun ulkopuolelle, emmekä voi rajata sitä minkään konttiemme CSS:llä.
    // Jos se (tai joku muu 3. osapuolen upotus) fokusoi piilotetun/reunan
    // ulkopuolella olevan elementin, selain vierittää koko sivua näyttääkseen sen -
    // tämä ohittaa html/body:n overflow-x:hidden:in, koska se estää vain
    // käyttäjän oman vieritysyrityksen, ei ohjelmallista scrollIntoView'ta.
    // Nollataan vaakavieritys heti jos jokin pakottaa sen, sen sijaan että
    // yritettäisiin arvata etukäteen mikä upotus sen aiheuttaa.
    function resetHorizontalScroll() {
      if (window.scrollX !== 0) window.scrollTo(0, window.scrollY)
    }
    window.addEventListener('scroll', resetHorizontalScroll, { passive: true })
    return () => window.removeEventListener('scroll', resetHorizontalScroll)
  }, [])

  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <AppRoutes />
          <FloatingCart />
          <ActiveOrderBubble />
          <ReviewPrompt />
          <CookieConsent />
          <AddressGate />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
