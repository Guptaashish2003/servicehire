import { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import useSWR, { mutate } from 'swr';

const fetcher = (url: string) =>
  fetch(url, {
    headers: {
      Authorization: `Bearer ${localStorage.getItem('token')}`
    }
  }).then(res => res.json());

export default function Requests() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  const { data, error, mutate } = useSWR('/api/swap-requests', fetcher);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (!token || !userStr) {
      router.push('/login');
      return;
    }
    setUser(JSON.parse(userStr));
  }, [router]);

  const handleResponse = async (requestId: string, accept: boolean) => {
    try {
      const res = await fetch(`/api/swap-response/${requestId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ accept })
      });

      if (res.ok) {
        mutate();
        alert(`Request ${accept ? 'accepted' : 'rejected'} successfully!`);
      } else {
        const error = await res.json();
        alert(`Error: ${error.error}`);
      }
    } catch (err) {
      console.error(err);
      alert('Error processing request');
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
              <Link href="/marketplace" className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-500 hover:text-gray-700">
                Marketplace
              </Link>
              <Link href="/requests" className="inline-flex items-center px-1 pt-1 text-sm font-medium text-gray-900 border-b-2 border-indigo-500">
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
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Swap Requests</h1>

          {error && <p className="text-red-600">Failed to load requests</p>}
          {!data && !error && <p>Loading...</p>}

          <div className="grid gap-8 md:grid-cols-2">
            {/* Incoming Requests */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Incoming Requests</h2>
              {data?.incoming?.length === 0 ? (
                <p className="text-gray-500">No incoming requests</p>
              ) : (
                data?.incoming?.map((request: any) => (
                  <div key={request._id} className="bg-white rounded-lg shadow p-4 mb-4">
                    <div className="mb-3">
                      <h3 className="font-semibold">From: {request.fromUser.name}</h3>
                      <p className="text-sm text-gray-600">{request.fromUser.email}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-gray-50 p-3 rounded">
                        <h4 className="font-medium text-sm">Their Offer:</h4>
                        <p className="text-sm">{request.mySlot.title}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(request.mySlot.startTime).toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded">
                        <h4 className="font-medium text-sm">Wants Your:</h4>
                        <p className="text-sm">{request.theirSlot.title}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(request.theirSlot.startTime).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <button
                        onClick={() => handleResponse(request._id, true)}
                        className="flex-1 px-3 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => handleResponse(request._id, false)}
                        className="flex-1 px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Outgoing Requests */}
            <div>
              <h2 className="text-xl font-semibold mb-4">Outgoing Requests</h2>
              {data?.outgoing?.length === 0 ? (
                <p className="text-gray-500">No outgoing requests</p>
              ) : (
                data?.outgoing?.map((request: any) => (
                  <div key={request._id} className="bg-white rounded-lg shadow p-4 mb-4">
                    <div className="mb-3">
                      <h3 className="font-semibold">To: {request.toUser.name}</h3>
                      <p className="text-sm text-gray-600">{request.toUser.email}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-gray-50 p-3 rounded">
                        <h4 className="font-medium text-sm">Your Offer:</h4>
                        <p className="text-sm">{request.mySlot.title}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(request.mySlot.startTime).toLocaleString()}
                        </p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded">
                        <h4 className="font-medium text-sm">Requesting:</h4>
                        <p className="text-sm">{request.theirSlot.title}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(request.theirSlot.startTime).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="text-center">
                      <span className="inline-block px-3 py-1 bg-yellow-200 text-yellow-800 rounded-full text-sm">
                        Pending
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}