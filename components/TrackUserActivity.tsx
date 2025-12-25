"use client"
import { updateUser } from "@/lib/action";
import { UserActivityContextType } from "@/lib/definitions";
import { updateExpireTime } from "@/lib/utils";
import { socket } from "@/socket";
import { createContext, useContext, useEffect, useState } from "react";
import { Socket } from "socket.io-client";

const checkForInactivity = async (isActive:boolean, socket: Socket) => {
  const expireTime = Number(localStorage.getItem("expireTime")); // Convert to number
  // console.log(isActive)
  if (!expireTime || expireTime < Date.now()) {
    return false;
  }
  
  if(!isActive) {
    // console.log("Call api")
    const result = await updateUser();
    socket.emit("update user", result)
  }
    
  return true; // Still active
};

const UserActivityContext = createContext<UserActivityContextType>({
  isActive: false,
});

export const useUserActivity = () => useContext(UserActivityContext);

export const TrackUserActivityProvider = ({ children } : { children: React.ReactNode; }) => {
    const [isActive,setIsActive] = useState(false);
    useEffect(() => {
      socket.connect();
      console.log("Socket connected:", socket.id);
  
      return () => {
        socket.disconnect();
        console.log("Socket disconnected (provider unmounted)");
      };
    }, []);
    //Check for user inactivity
    useEffect(() => {
      const interval = setInterval(async () => {
        const isCurrentlyActive = await checkForInactivity(isActive, socket);
        setIsActive(isCurrentlyActive); // update the state
      }, 1000); // Check every second
    
      return () => clearInterval(interval);
    }, [isActive]); // Only run on mount/unmount
      
    // Update user activity
    useEffect(() => {
      updateExpireTime();
    
      // Event handlers to detect user activity
      const handleUserActivity = async () => {
          updateExpireTime(); // Update expire time when the user interacts
      };
    
      window.addEventListener("click", handleUserActivity);
      window.addEventListener("keypress", handleUserActivity);
      window.addEventListener("mousemove", handleUserActivity);
      window.addEventListener("scroll", handleUserActivity);
    
      return () => {
        window.removeEventListener("click", handleUserActivity);
        window.removeEventListener("keypress", handleUserActivity);
        window.removeEventListener("mousemove", handleUserActivity);
        window.removeEventListener("scroll", handleUserActivity);
      };
    }, []); // Empty dependency to avoid unnecessary reruns of this effect
      

    return (
      <UserActivityContext.Provider value={{ isActive }}>
        {children}
      </UserActivityContext.Provider>
    );

}   