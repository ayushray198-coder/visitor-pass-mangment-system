import { createContext, useContext, useState } from "react";
import { removeToken,setToken } from "../utils/token.js"

const AuthContext = createContext()

export const AuthProvider = ({children}) => {
    const [user, setUser] = useState(() => {
        try { return JSON.parse(localStorage.getItem("user") || "null"); }
        catch { return null; }
    })

    const login = (data) => {
        setToken(data.token)
        localStorage.setItem("user", JSON.stringify(data.user || data))

        setUser(data.user || data)
    }

    const logout = () => {
        removeToken()
        localStorage.removeItem("user")

        setUser(null)
    }

    return (
        <AuthContext.Provider value={{
            user,
            login,
            logout,
            loading: false
        }}>{children}</AuthContext.Provider>
    )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
    return useContext(AuthContext)
}
