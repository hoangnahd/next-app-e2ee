"use client";

import Link from "next/link";
import { Logout } from "@mui/icons-material";
import Image from "next/image";
import { getSession, logout } from "@/lib/action";
import { useEffect, useState } from "react";
import { SessionPayload } from "@/lib/definitions";

const RightBar = () => {
  const [currentUser, setCurrentUser] = useState<SessionPayload>();

  useEffect(() => {
    (async () => {
      try {
        const session = await getSession();
        setCurrentUser(session);
      } catch (error) {
        console.error("Error fetching session:", error);
      }
    })();
  }, []);

  // Optionally, you can render a loading fallback if currentUser is null.
  if (!currentUser) {
    return <></>; // Or return a spinner, etc.
  }

  return (
    <div className="flex flex-col items-center justify-end w-full gap-4 text-xl">
      <Link href="/profile">
        <div className="relative overflow-hidden rounded-full w-[50px] h-[50px]">
          <Image
            className="object-cover w-full h-full"
            src={currentUser?.profileImage || "/person_50.webp"}
            fill
            alt="image"
            sizes="50px"
            priority
          />
        </div>
      </Link>
      <div className="hover:bg-zinc-700 transition duration-200 ease-in-out p-2 rounded-full">
        <Logout
          onClick={async () => {
            localStorage.removeItem(`PrivateKey_${currentUser?.userId}`);
            localStorage.removeItem("dh_p");
            await logout();
            // redirect("/");
            window.location.reload();
          }}
          className="cursor-pointer"
          sx={{ color: "white" }}
        />
      </div>
    </div>
  );
};

export default RightBar;
