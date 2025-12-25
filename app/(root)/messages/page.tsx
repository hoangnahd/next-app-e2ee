"use client"

import Image from "next/image"

export default function Home() {
    return (
        <div className="fixed inset-0 left-1/2 top-1/3">
            <Image
                width={197}
                height={199}
                src="/messenger-icon.webp"
                alt="message icon"
                // Remove relative sizing class; use fixed size instead:
                className="w-[197px] h-[199px]"
                priority
            />
        </div>
      );
}