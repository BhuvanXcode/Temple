import React, { useState, useEffect } from 'react';
import { fetchWithAuth } from '../services/api';
import { Calendar, Clock, Users, Plus, Trash2 } from 'lucide-react';

export default function AdminDashboard() {
  const [slots, setSlots] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // New Slot Form
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [seats, setSeats] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [slotToDelete, setSlotToDelete] = useState<number | null>(null);
  const [bookingToDelete, setBookingToDelete] = useState<number | null>(null);

  const loadData = async () => {
    try {
      const [slotsData, bookingsData] = await Promise.all([
        fetchWithAuth('/slots'),
        fetchWithAuth('/all-bookings'),
      ]);
      setSlots(slotsData);
      setBookings(bookingsData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await fetchWithAuth('/slots', {
        method: 'POST',
        body: JSON.stringify({ date, time, availableSeats: parseInt(seats) }),
      });
      setSuccess('Slot added successfully!');
      setDate('');
      setTime('');
      setSeats('');
      loadData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteSlot = (id: number) => {
    setSlotToDelete(id);
  };

  const confirmDeleteSlot = async () => {
    if (slotToDelete === null) return;
    setError('');
    setSuccess('');
    try {
      await fetchWithAuth(`/slots/${slotToDelete}`, { method: 'DELETE' });
      setSuccess('Slot deleted successfully!');
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSlotToDelete(null);
    }
  };

  const handleDeleteBooking = (id: number) => {
    setBookingToDelete(id);
  };

  const confirmDeleteBooking = async () => {
    if (bookingToDelete === null) return;
    setError('');
    setSuccess('');
    try {
      await fetchWithAuth(`/bookings/${bookingToDelete}`, { method: 'DELETE' });
      setSuccess('Booking deleted successfully!');
      loadData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBookingToDelete(null);
    }
  };

  if (loading) return <div className="text-center py-12">Loading...</div>;

  return (
    <div className="space-y-12">
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Add New Slot</h2>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          {error && <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">{error}</div>}
          {success && <div className="bg-green-50 text-green-600 p-3 rounded-lg mb-4 text-sm">{success}</div>}
          <form onSubmit={handleAddSlot} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Time</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Available Seats</label>
              <input
                type="number"
                min="1"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-orange-500 outline-none"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-orange-600 text-white font-semibold py-2.5 rounded-xl hover:bg-orange-700 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="h-5 w-5" />
              Add Slot
            </button>
          </form>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Manage Slots</h2>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-sm font-medium text-gray-600">
                  <th className="p-4">Date</th>
                  <th className="p-4">Time</th>
                  <th className="p-4">Available Seats</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {slots.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-gray-500">No slots available</td>
                  </tr>
                ) : (
                  slots.map((slot) => (
                    <tr key={slot.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                      <td className="p-4 font-medium text-gray-900">{slot.date}</td>
                      <td className="p-4 text-gray-600">{slot.time}</td>
                      <td className="p-4 text-gray-600">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          slot.availableSeats > 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          {slot.availableSeats} seats
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteSlot(slot.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors inline-flex items-center justify-center"
                          title="Delete Slot"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">All Bookings</h2>
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-sm font-medium text-gray-600">
                  <th className="p-4">ID</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Date & Time</th>
                  <th className="p-4">Tickets</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Payment</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {bookings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-gray-500">No bookings available</td>
                  </tr>
                ) : (
                  bookings.map((booking) => (
                    <tr key={booking.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                      <td className="p-4 font-mono text-gray-500">#{booking.id}</td>
                    <td className="p-4">
                      <div className="font-medium text-gray-900">{booking.userName}</div>
                      <div className="text-gray-500 text-xs">{booking.userEmail}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-gray-900">{booking.date}</div>
                      <div className="text-gray-500 text-xs">{booking.time}</div>
                    </td>
                    <td className="p-4 text-gray-600 font-medium">{booking.tickets}</td>
                    <td className="p-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {booking.status}
                      </span>
                    </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          booking.paymentStatus === 'SUCCESS' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {booking.paymentStatus}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => handleDeleteBooking(booking.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors inline-flex items-center justify-center"
                          title="Delete Booking"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Delete Confirmation Modal */}
      {slotToDelete !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Slot</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to delete this slot? This action cannot be undone.</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setSlotToDelete(null)}
                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteSlot}
                className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 rounded-xl transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Booking Confirmation Modal */}
      {bookingToDelete !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Booking</h3>
            <p className="text-gray-600 mb-6">Are you sure you want to delete this booking? This action cannot be undone, and available seats will be restored.</p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setBookingToDelete(null)}
                className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteBooking}
                className="px-4 py-2 bg-red-600 text-white font-medium hover:bg-red-700 rounded-xl transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
