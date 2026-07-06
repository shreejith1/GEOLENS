import React, { useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import LandingPage from './components/LandingPage';
import MainApp from './components/MainApp';
import './App.css';

function App() {
  const [showApp, setShowApp] = useState(false);
  const [initialQuery, setInitialQuery] = useState(null);

  const handleStartAnalysis = (query) => {
    setInitialQuery(query);
    setShowApp(true);
  };

  return (
    <BrowserRouter>
      <div className="App">
        {!showApp ? (
          <LandingPage onStartAnalysis={handleStartAnalysis} />
        ) : (
          <MainApp initialQuery={initialQuery} />
        )}
      </div>
    </BrowserRouter>
  );
}

export default App;
