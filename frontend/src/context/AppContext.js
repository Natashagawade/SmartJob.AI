import React, { createContext, useContext, useState, useEffect } from 'react';

const Ctx = createContext({});

export function AppProvider({ children }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [trackerJobs, setTrackerJobs] = useState(null); // null = not loaded
  const [darkMode, setDarkModeState] = useState(() => {
    const stored = localStorage.getItem('sj_darkMode');
    return stored !== null ? stored === 'true' : true; // default dark
  });

  // Apply/remove 'dark' class on <html> whenever darkMode changes
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    localStorage.setItem('sj_darkMode', String(darkMode));
  }, [darkMode]);

  const setDarkMode = (val) => {
    setDarkModeState(val);
  };

  return (
    <Ctx.Provider value={{ sidebarCollapsed, setSidebarCollapsed, trackerJobs, setTrackerJobs, darkMode, setDarkMode }}>
      {children}
    </Ctx.Provider>
  );
}
export const useApp = () => useContext(Ctx);
