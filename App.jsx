import {routes} from './routes/routes'

export default function App() {
  const Page = routes[window.location.pathname]
  return Page ? <Page/> : <main className="p-6"><h1>Page not found</h1><a href="/">Return to kiosk</a></main>
}
