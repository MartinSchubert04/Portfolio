import "./App.css"
import { AppRouter } from "./routes"
import { ToastContainer } from "@components/Toast/ToastContainer"
import { CrtOverlay } from "@components/CrtOverlay/CrtOverlay.component"

function App() {
  return (
    <div className="App">
      <AppRouter />
      <ToastContainer />
      <CrtOverlay />
    </div>
  )
}

export default App
