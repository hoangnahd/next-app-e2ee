import Image from "next/image";
import { useState } from "react";

export const BottomChat = ({handleSendMessage}: {handleSendMessage: (message: string) => Promise<Boolean>}) => {
    const [message, setMessage] = useState("");

    const handleEnterPress = async (e:React.KeyboardEvent<HTMLInputElement>): Promise<void> => {
        if (e.key === "Enter") {
            e.preventDefault();
            const isSuccess = await handleSendMessage(message);
            if(isSuccess)
                setMessage("");
        }
    };

    return (
        <div className="flex justify-center items-center w-full">
            <div className="relative" style={{ width: "60%" }}>
                <input 
                    className="border"
                    style={{ 
                        borderRadius: "50px", // Custom roundness
                        paddingLeft: "16px",  // Custom left padding
                        paddingRight: "16px", // Custom right padding
                        height: "42px",
                        background: "black",
                        width: "100%" // Now input fills its parent container (which is 60% of outer width)
                    }}
                    placeholder="message..."
                    value={message}
                    onKeyDown={handleEnterPress}
                    onChange={(e) => setMessage(e.target.value)}
                />

                {message && (
                <button 
                    className="absolute inset-y-0 right-0 flex items-center w-10 bg-transparent"
                    onClick={async () => {
                    const isSuccess = await handleSendMessage(message);
                    if (isSuccess) setMessage("");
                    }}
                >
                    <Image src="/send.svg" alt="Send Icon" width={24} height={24} style={{ color: "white" }}/>
                </button>
                )}
            </div>
            </div>

    );
}