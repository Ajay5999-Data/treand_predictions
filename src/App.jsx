import { useState } from "react";
import Auth from "./Auth";
import Dashboard from "./Dashboard";

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const token = sessionStorage.getItem("fashion_token");
    const username = sessionStorage.getItem("fashion_username");

    return token && username ? { token, username } : null;
  });

  function handleLogout() {
    sessionStorage.removeItem("fashion_token");
    sessionStorage.removeItem("fashion_username");
    setCurrentUser(null);
  }

  if (!currentUser) {
    return <Auth onLogin={setCurrentUser} />;
  }

  return (
    <>
      <div style={{
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: "15px",
        padding: "12px 25px",
        background: "#111827",
        color: "white"
      }}>
        <span>Welcome, {currentUser.username}</span>
        <button
          onClick={handleLogout}
          style={{
            padding: "9px 18px",
            border: "none",
            borderRadius: "7px",
            background: "#ef4444",
            color: "white",
            cursor: "pointer"
          }}
        >
          Logout
        </button>
      </div>

      <Dashboard />
    </>
  );
}

export default App;
