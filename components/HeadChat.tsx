import { IUser } from "@/lib/definitions";
import { checkUserActive } from "@/lib/utils";
import Image from "next/image";
import { useEffect, useState } from "react";
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

const formatDate = (date: Date | string | undefined): string => {
  if (!date) {
    console.log("Invalid date!");
    return "";
  }
  
  // Convert the input to a Date if necessary
  const parsedDate = typeof date === 'string' ? new Date(date) : date;
  
  if (!(parsedDate instanceof Date) || isNaN(parsedDate.getTime())) {
    console.log("Invalid date!");
    return 'Invalid date';
  }
  
  const now = dayjs();
  const dateTime = dayjs(parsedDate);

  // Check for future dates
  if (dateTime.isAfter(now)) return 'In the future';

  const diffInSeconds = now.diff(dateTime, 'second');

  // Use relative time for dates within the past year
  if (diffInSeconds < 31536000) {
    return dateTime.fromNow();
  }
  
  // Otherwise, display a formatted date
  return dateTime.format('ll'); // e.g., "Jan 1, 2021"
};


export const HeadChat = ({other}: {other:IUser}) => {
    // Dummy state to force re-render periodically
    const [tick, setTick] = useState(0);
    useEffect(() => {
        const interval = setInterval(() => setTick(t => t + 1), 1000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="flex items-center align-middle justify-between">
            <div className="flex relative ">
                <div className="relative overflow-hidden rounded-full w-[55px] h-[55px]">
                    <Image className="object-cover w-full h-full" 
                        src={"/person_50.webp"}  
                        fill
                        alt="person"
                        sizes="55px"
                        priority
                    />                                         
                </div>
                <div className="absolute bottom-0 left-10 w-[15px] h-[15px]">
                    <Image className="w-full h-full object-cover" 
                        src={
                            checkUserActive(other.lastActivate) 
                            ? "/status-active_2_10.webp" 
                            : "/status-inactive_2_10.webp"
                        }  
                        width={15}
                        height={15}
                        alt="Status"
                        sizes="15px"
                        key={`status-${other.lastActivate}-${tick}`}
                        priority
                    />
                </div>
                
                <div className="flex flex-col justify-center ml-2 mt-2 text-lg">
                    <h3 className="text-lg -mb-1">
                        {other?.username}
                    </h3>
                    <div className="text-[12px] -mt-1 italic">
                        {checkUserActive(other?.lastActivate) ? (
                            <p>Active</p>
                        ) : (
                            <p>Last seen {formatDate(other.lastActivate)}</p>
                        )}
                    </div>
                </div>
            </div>
            <div className="flex items-center gap-3 cursor-pointer">
                {/* Custom Call Icon */}
                <Image
                    src="/call.svg"
                    alt="Call Icon"
                    width={40}
                    height={28}
                    className="w-10 h-7"
                />

                {/* Custom Videocam Icon */}
                <Image
                    src="/video-cam.svg"
                    alt="Videocam Icon"
                    width={35}
                    height={23}
                    className="flex items-center p-1 bg-transparent"
                    style={{ color: "white" }}
                    
                />

                {/* Custom Info Icon */}
                <Image
                    src="/info-outline.svg"
                    alt="Info Icon"
                    width={40}
                    height={28}
                    className="w-10 h-7"
                    style={{color:"white"}}
                />
            </div>
        </div>
    )
}