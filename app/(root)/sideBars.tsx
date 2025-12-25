"use client";

import dynamic from "next/dynamic";
import { TrackUserActivityProvider } from "../../components/TrackUserActivity";
import RightBar from "./RightBar";

const LeftBar = dynamic(() => import("@/app/(root)/LeftBar"), { ssr: false, loading: () => <div>Loading LeftBar...</div> });

export default function SideBars({ children }: {children: React.ReactNode}) {
  return (
    <div className="flex h-screen">
      <div className="w-[275px] min-w-[275px]">
        <LeftBar />
      </div>
      <main className="flex-grow">
        <TrackUserActivityProvider>{children}</TrackUserActivityProvider>
      </main>
      <div className="w-[75px] min-w-[75px] h-full border-l py-5">
        <RightBar />
      </div>
    </div>
  );
}


