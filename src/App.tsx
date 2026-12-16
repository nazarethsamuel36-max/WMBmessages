import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { WelcomePage } from './pages/WelcomePage';
import { DockPage } from './pages/DockPage';
import { PresentationPage } from './pages/PresentationPage';
import { ProjectorPage } from './pages/ProjectorPage';

const App: React.FC = () => {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<WelcomePage />} />
        <Route path="/dock" element={<DockPage />} />
        <Route path="/lowerthirds" element={<PresentationPage />} />
        <Route path="/presentation" element={<PresentationPage />} />
        <Route path="/projector" element={<ProjectorPage />} />
      </Routes>
    </Router>
  );
};

export default App;
