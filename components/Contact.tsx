import { ContactProps } from "@/lib/definitions";
import { format } from "date-fns";
import Image from "next/image";

const formatDate = (date: Date | undefined): string => {
  if(!date) {
    console.log("Invalid date!");
    return "";
  }
  
  // Parse the input date
  const parsedDate = typeof date === 'string' ? new Date(date) : date;

  // Validate if the parsed date is valid
  if (!(parsedDate instanceof Date) || isNaN(parsedDate.getTime())) return 'Invalid date';


  const now = new Date();
  const diff = (now.getTime() - parsedDate.getTime()) / 1000;

  // Check for future dates
  if (diff < 0) return 'In the future';
  
  // Determine the appropriate time difference
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)} minute${Math.floor(diff / 60) > 1 ? 's' : ''} ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hour${Math.floor(diff / 3600) > 1 ? 's' : ''} ago`;
  if (diff < 2592000) return `${Math.floor(diff / 86400)} day${Math.floor(diff / 86400) > 1 ? 's' : ''} ago`;
  if (diff < 31536000) return `${Math.floor(diff / 2592000)} month${Math.floor(diff / 2592000) > 1 ? 's' : ''} ago`;

  // Fallback to a full date format using date-fns
  return format(parsedDate, 'PPP');
  
};

export const Contact: React.FC<ContactProps> = ({
  username,
  profileImage,
  currentUserId = "",
  lastMessage = null
}) => {
  console.log("lastMessage.createdAt: ", lastMessage?.createdAt)
  return (
    <>

      <div className="overflow-hidden rounded-full w-[60px] h-[50px]">
        <Image
          className="object-cover w-full h-full"
          src={profileImage || "/person.webp"}
          width={50}
          height={36}
          alt="person"
          sizes="50px"
          priority
        />
      </div>
      <div className="flex flex-col items-start text-white w-full">
  <span className="font-bold">{username}</span>
  {lastMessage && (
    <div className="flex flex-row -mt-1 justify-between w-full items-center">
      <div className="flex-1 text-left">
        <p
          className={`text-white text-sm whitespace-nowrap overflow-hidden text-ellipsis max-w-[100px] ${
            lastMessage.seenBy && !lastMessage.seenBy.includes(currentUserId)
              ? "font-bold"
              : "font-normal"
          }`}
        >
          {lastMessage.sender !== currentUserId
            ? lastMessage.text
            : `You: ${lastMessage.text}`}
        </p>
      </div>
      <p className="text-gray-400 text-[12px] italic tracking-tighter ml-2">
        {formatDate(lastMessage?.createdAt)}
      </p>
    </div>
  )}
</div>

    </>
  );
};
