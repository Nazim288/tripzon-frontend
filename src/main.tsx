import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { ContactsProvider } from "./api/contacts";
import { ResortProvider } from "./api/resort";
import { AuthProvider } from "./auth/AuthProvider";
import "./index.css";
import { ChatRealtimeProvider } from "./api/chatRealtime";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <ChatRealtimeProvider>
          <ResortProvider><ContactsProvider><App /></ContactsProvider></ResortProvider>
        </ChatRealtimeProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
