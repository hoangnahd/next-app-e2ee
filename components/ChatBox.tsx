import { useRef, useEffect } from "react";
import Image from "next/image";
import { checkUserActive } from "@/lib/utils";
import { IDecryptedMessage, IUser } from "@/lib/definitions";

export const ChatBox = ({ messages, other, currentUserId }:{messages:IDecryptedMessage[] | undefined, other:IUser, currentUserId:string}) => {
    const bottomRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        // Smoothly scroll to the bottom of the chat when new messages are added
        bottomRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "end",
            inline: "nearest"
        });
    }, [messages]);

    if(!messages)
        return <div></div>;
    let lastSeenMsg = null;
    for (let i = messages.length - 1; i >= 0; i--) {
        const msg = messages[i];
        if (msg && msg.seenBy && msg.sender === currentUserId && msg.seenBy.includes(other?._id)) {
            lastSeenMsg = msg._id;
            break; // Stop searching once found
        }
    }

    return (
        <div className="flex flex-col flex-auto h-full relative">
            <div className="flex flex-col flex-auto flex-shrink-0 rounded-2xl h-full">
                <div className="flex flex-col h-full overflow-x-auto mb-1">
                    <div className="flex flex-col h-full">
                        <div className="grid grid-cols-12">
                            <div className="col-span-12 flex flex-col items-center gap-2 py-3">   
                                <div className="relative overflow-hidden rounded-full w-[88px] h-[88px] ">
                                    <Image
                                        className="object-cover w-full h-full cursor-pointer"
                                        src={other?.profileImage || "/person_50.webp"}
                                        fill
                                        alt="person"
                                        sizes="88px"
                                        priority
                                    />
                                </div>
                                <div className="text-2xl font-bold">{other?.username}</div>
                            </div>
                            
                            {messages.map((Message:IDecryptedMessage, index:number) => (                               
                                <div
                                    key={index}
                                    className={`p-1 rounded-lg ${Message?.sender === currentUserId
                                        ? `col-start-6 col-end-13`
                                        : "col-start-1 col-end-8"}`}
                                >
                                    <div className={`flex flex-col ${Message?.sender === currentUserId ? 'items-end' : 'items-start'}`}>
                                        <div className={`relative flex items-center ${Message?.sender === currentUserId ? 'flex-row-reverse' : 'flex-row'}`}>
                                            {Message?.sender !== currentUserId && (
                                                <div className="relative">
                                                    <div className="relative overflow-hidden rounded-full w-[50px] h-[50px] mb-1">
                                                        <Image
                                                            className="object-cover w-full h-full cursor-pointer"
                                                            src={other?.profileImage || "/person_50.webp"}
                                                            fill
                                                            alt="person"
                                                            sizes="50"
                                                        />
                                                    </div>
                                                    {
                                                        checkUserActive(other?.lastActivate) &&
                                                        <Image 
                                                            className="absolute bottom-0 left-9 w-[15px] h-[15px] object-cover" 
                                                            src={
                                                                checkUserActive(other?.lastActivate) 
                                                                ? "/status-active_2_10.webp" 
                                                                : "/status-inactive_2_10.webp"
                                                            }  
                                                            width={15}
                                                            height={15}
                                                            alt="Status"
                                                            sizes="15px"
                                                            priority
                                                        />
                                                    }
                                                </div>
                                            )}
                                            {/* {Message.audioCall && (
                                                
                                                <div
                                                    className={`relative text-sm py-2 px-4 shadow rounded-xl ml-3 bg-zinc-800`}
                                                >
                                                    {(Message.response == "cancel" || !Message.response) ? (
                                                        <div className="flex flex-row gap-4 items-center px-3">
                                                            <PhoneMissed sx={{color:"white"}} />
                                                            <div className="flex flex-col">
                                                                <div className="text-lg font-bold">Call</div>
                                                                {formatDateTime(Message.createdAt)}
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-row gap-4 items-center px-3">
                                                            <Phone sx={{color:"white"}} />
                                                            <div className="flex flex-col">
                                                                <div className="text-lg font-bold flex flex-col gap-2">Call</div>
                                                                {formatDuration(Message.timeCount)}
                                                       
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            )} */}
                                            {Message.text && (
                                                <div
                                                    className={`relative text-base py-2 px-4 shadow rounded-2xl ${Message?.sender=== currentUserId
                                                        ? "mr-3 bg-sky-700"
                                                        : "ml-3 bg-zinc-800"}`}
                                                >
                                                    {Message.text}
                                                </div>
                                            )}
                                            {/* {
                                                Message.audio && (
                                                    <audio controls className="px-3">
                                                        <source src={Message.audio} type="audio/wav" />
                                                        Your browser does not support the audio element.
                                                    </audio>
                                                )
                                            } */}
                                            {/* {Message.file && (
                                                isImageURL(Message.file) ? (
                                                    <MessageWithImage currentUserId={currentUserId} Message={Message} />
                                                ) : (
                                                   isVideoURL(Message.file) ? (
                                                    <video controls className="max-w-[600px] rounded-lg">
                                                        <source src={Message.file} type={`video/${Message.file.split('.').pop()}`} />
                                                        Your browser does not support the video tag.
                                                    </video>
                                                   ) : <MessageWithFile url={Message.file}/>
                                                ))
                                            } */}

                                        </div>
                                        {
                                        lastSeenMsg === Message._id 
                                        && (
                                            <div className="relative overflow-hidden rounded-full w-[20px] h-[20px] mt-1 mr-1 cursor-pointer">
                                                <Image
                                                    className="object-cover w-full h-full cursor-pointer"
                                                    src={other?.profileImage || "/person_50.webp"}
                                                    fill
                                                    alt="person"
                                                    sizes="20"
                                                />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                            <div ref={bottomRef} />
                        </div>
      
                    </div>
                </div>
            </div>
        </div>
    ) 
}