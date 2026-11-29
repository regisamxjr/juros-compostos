import Home from './pages/home'
import { LanguageProvider } from './language/LanguageContext'

function App() {
  return (
    <LanguageProvider>
      <Home />
    </LanguageProvider>
  )
}

export default App
