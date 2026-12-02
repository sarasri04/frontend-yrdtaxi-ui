
import React from "react";
import { BrowserRouter } from "react-router-dom";

import Header from "./components/Header";
import Footer from "./components/Footer";
import RoutesPage from "./routes";

import "./styles/global.css";

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <Header />

        <main className="app-content">
          <RoutesPage />
        </main>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
