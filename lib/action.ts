export const getContacts = async (value: string) => {
    try {
        const res = await fetch(`/api/users/search/${value ? value : "!@"}`);
        
        if (!res.ok) {
            throw new Error(`Error: ${res.status}`);
        }
        return res.json();; // Set filtered contacts
    } catch (error) {
        console.error("Failed to fetch contacts:", error);
    }
};

export const createChat = async (contactId:string, currentUserId: string) => {
    try {
        const res = await fetch("/api/chats", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                members: [currentUserId, contactId]
            })
        });

        if (!res.ok) {
            throw new Error(`Error: ${res.statusText}`);
        }

        const result = await res.text();
        // router.push("/messages/" + result._id);

        return result;
    } catch (error) {
        console.error("Failed to create chat:", error);
    }
};

export async function getSession() {
  try {
    const storedSession = localStorage.getItem("session");
    if (storedSession) {
        return JSON.parse(storedSession);
    }
    const response = await fetch('/api/session', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.error('Failed to fetch session');
      return null;
    }

    const session = await response.json();
    localStorage.setItem("session", JSON.stringify(session));
    return session;
  } catch (error) {
    console.error('Error fetching session:', error);
    return null;
  }
}

export const logout = async () => {
    try {
        // Call the logout API to delete the session cookie
        const response = await fetch('/api/auth/logout', {
            method: 'POST', // Ensure it's a POST request
        });

        if (response.ok) {
            localStorage.removeItem("session");
        // Optionally, redirect the user after successful logout
            window.location.reload() // Redirect to login or homepage
        } else {
            console.error('Logout failed');
        }
    } catch (error) {
        console.error('Error logging out:', error);
    }
};

export const sendMessage = async (fullPayload:string) => {
    try {
        // Check if there's anything to send
        if (!fullPayload) {
            return;
        }
        const res = await fetch("/api/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json", // Set content type to JSON
            },
            body: JSON.stringify({ fullPayload }), // Convert the message to JSON format
        });
        if(res && res.ok){
            return res.json();
        }
        console.error(res.text);
        return null;
        
    } catch (error) {
        console.log('Error sending message:', error);
    }
};

export const fetchChatList = async () => {
    try {
        // Check if there's anything to send
        const res = await fetch("/api/users", {
            method: "GET",
            headers: {
                "Content-Type": "application/json", // Set content type to JSON
            }
        });
        let data = [];
        if(res.ok)
            data = await res.json();
        else
            console.log(res.text())
        return data;
    } catch (error) {
        console.log('Error sending message:', error);
    }
};

export const fetchChatDetail = async (chatId:string | string[] |undefined) => {
    try {
        // Check if there's anything to send
        if(!chatId)
            return null;
        const res = await fetch("/api/chats/"+ chatId, {
            method: "GET",
            headers: {
                "Content-Type": "application/json", // Set content type to JSON
            }
        });
        let data = null;
        if(res.ok)
            data = await res.json();

        console.log(data)
        return data;
    } catch (error) {
        console.log('Error sending message:', error);
    }
}; 

export const updateUser = async (publicKey:string = "", encryptedPrivateKey:string="") => {
    try {
        const result = await fetch(`/api/users/update`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            }, 
            body: JSON.stringify({publicKey, encryptedPrivateKey})
        })
        let data = null;
        if(result && result.ok)
            data = await result.json()
        return data;
    } catch (error) {
        console.error("Error updating user activity:", error);
    }
};

export const fetchDHConfig = async () => {
    try {
        const res = await fetch(`/api/auth/dh-config`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json"
            }
        })

        if(res.ok) {
            const data = await res.json();
            return data
        }

        return null;

        
        
    } catch (error) {
        console.error("Error updating user activity:", error);
    }
};
export const updateSeenMessages = async (chatId: string) => {
    try {
      const response = await fetch(`/api/chats/${chatId}`, { method: "POST" });
      if (!response.ok) {
        console.error("Failed to update seen messages:", response.text);
      }
      return response.json();
    } catch (error) {
      console.error("Error updating seen messages:", error);
    }
  }

