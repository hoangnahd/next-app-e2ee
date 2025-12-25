export default function Loading() {
    // You can add any UI inside Loading, including a Skeleton.
    return (
        <div className='relative h-screen w-full'>
            <div className="spinner-wrapper">
            <div className="spinner"></div>
            </div>
        </div>
    );
  }