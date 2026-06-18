
  import { createRoot } from "react-dom/client";
  import App from "./app/App.tsx";
  import { AppProvider } from "./app/context/AppContext";
  import "./styles/index.css";

  const saved = localStorage.getItem('parkwise_theme');
  if (saved === 'light') document.documentElement.classList.remove('dark');
  else document.documentElement.classList.add('dark');

  createRoot(document.getElementById("root")!).render(
    <AppProvider>
      <App />
    </AppProvider>
  );
  