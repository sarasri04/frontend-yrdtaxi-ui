import React from "react";
import { BrowserRouter } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
import RoutesPage from "./routes";

import "./styles/global.css";
import "./styles/ui.css";

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Header />

        <main className="app-content app-main">
          <RoutesPage />
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
