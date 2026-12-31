import React from "react";
import ReactDOM from "react-dom/client";

import App from "./App";

import "./index.css";
import { AuthProvider } from "./context/AuthContext";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { queryClient } from "./api/queryClient.js";
import { Provider } from "react-redux";
import { store } from "./store/index.js";

ReactDOM.createRoot(
  document.getElementById("root")
).render(
  <React.StrictMode>

    

      <QueryClientProvider client={queryClient}>
      <Provider store={store}>
      <AuthProvider>
        <App />
      </AuthProvider>
      </Provider>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} buttonPosition="bottom-right" />}
      </QueryClientProvider>

    

  </React.StrictMode>
);
