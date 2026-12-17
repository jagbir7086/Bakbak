import { createContext, useState, useEffect, useContext } from "react";
import { socket } from "../services/socket";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("bakbak_user");
    return savedUser ? JSON.parse(savedUser) : null;
  });

  useEffect(() => {
    if (user) {
      // User logged in hai toh socket connect karo
      socket.connect();
      socket.emit("add_user", user.id || user._id);
    } else {
      socket.disconnect();
    }
  }, [user]);

  const loginUser = (userData) => {
    localStorage.setItem("bakbak_user", JSON.stringify(userData));
    setUser(userData);
  };

  const logoutUser = () => {
    localStorage.removeItem("bakbak_user");
    socket.disconnect();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loginUser, logoutUser }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
