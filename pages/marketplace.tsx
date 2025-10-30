import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import useSWR from 'swr';

const fetcher = (url: string) =>
  fetch(url, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`
    }
  }).then(res => res.json());

export default function Marketplace() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [mySwappableSlots, setMySwappableSlots] = useState<any[]>([]);
  const [selectedMySlot, setSelectedMySlot] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedTheirSlot, setSelectedTheirSlot] = useState<any>(null);

  const { data: marketplaceData, error: marketplaceError, mutate } = useSWR('/api/swappable-slots', fetcher);
  const { data: myEventsData } = useSWR('/api/events', fetcher);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) {
      router.push('/login');
      return;
    }
    setUser(JSON.parse(userStr));
  }, [router]);

  useEffect(() => {
    if (myEventsData?.events) {
      const swappable = myEventsData.events.filter((event: any) => 
        event.status === 'SWAPPABLE' || event.status === 'SWAP_PENDING'
      );
      setMySwappableSlots(swappable);
      if (swappable.length > 0) {
        setSelectedMySlot(swappable[0]._id);
      }
    }
  }, [myEventsData]);

  const handleRequestSwap = (theirSlot: any) => {
    setSelectedTheirSlot(theirSlot);
    setShowModal(true);
  };

  const confirmSwap = async () => {
    if (!selectedMySlot || !selectedTheirSlot) return;

    try {
      const res = await fetch('/api/swap-requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          mySlotId: selectedMySlot,
          theirSlotId: selectedTheirSlot._id
        })
      });

      if (res.ok) {
        setShowModal(false);
        mutate(); // Refresh marketplace data
        alert('Swap request sent successfully!');
      }
    } catch (err) {
      console.error(err);
      alert('Error sending swap request');
    }
  };

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex space-x-8">
              <Link href="/dashboard" className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700">
                Dashboard
              </Link>
              <Link href="/marketplace" className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-900 border-b-2 border-indigo-500">
                Marketplace
              </Link>
              <Link href="/requests" className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700">
                Requests
              </Link>
            </div>
            <div className="flex items-center">
              <span className="mr-4 text-sm text-gray-700">{user.name}</span>
              <button
                onClick={() => {
                  localStorage.removeItem('token');
                  localStorage.removeItem('user');
                  router.push('/');
                }}
                className="text-sm text-indigo-600 hover:text-indigo-500"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Available Slots</h1>

          {marketplaceError && <p className="text-red-600">Failed to load slots</p>}
          {!marketplaceData && !marketplaceError && <p>Loading...</p>}

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {marketplaceData?.slots?.map((slot: any) => (
              <div key={slot._id} className="bg-white rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold mb-2">{slot.title}</h3>
                <p className="text-sm text-gray-600 mb-2">
                  {new Date(slot.startTime).toLocaleString()} - {new Date(slot.endTime).toLocaleString()}
                </p>
                <p className="text-sm text-gray-500 mb-4">
                  Offered by: {slot.owner.name} ({slot.owner.email})
                </p>
                <button
                  onClick={() => handleRequestSwap(slot)}
                  disabled={mySwappableSlots.length === 0}
                  className={`w-full px-4 py-2 rounded-md ${
                    mySwappableSlots.length === 0
                      ? 'bg-gray-300 cursor-not-allowed'
                      : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  }`}
                >
                  {mySwappableSlots.length === 0 ? 'No swappable slots' : 'Request Swap'}
                </button>
              </div>
            ))}
          </div>

          {marketplaceData?.slots?.length === 0 && (
            <p className="text-center text-gray-500 mt-8">No available slots found</p>
          )}
        </div>
      </div>

      {/* Swap Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4">Request Swap</h2>
            <p className="mb-4">You're requesting to swap with:</p>
            <div className="bg-gray-50 p-4 rounded mb-4">
              <h3 className="font-semibold">{selectedTheirSlot.title}</h3>
              <p className="text-sm text-gray-600">
                {new Date(selectedTheirSlot.startTime).toLocaleString()} - {new Date(selectedTheirSlot.endTime).toLocaleString()}
              </p>
              <p className="text-sm text-gray-500">By: {selectedTheirSlot.owner.name}</p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select your slot to offer:
              </label>
              <select
                value={selectedMySlot}
                onChange={(e) => setSelectedMySlot(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                {mySwappableSlots.map((slot) => (
                  <option key={slot._id} value={slot._id}>
                    {slot.title} ({new Date(slot.startTime).toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex space-x-4">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmSwap}
                className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
              >
                Confirm Swap
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}