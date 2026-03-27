import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { fetchWithAuth } from '../services/api';
import { Calendar, Clock, Users } from 'lucide-react';

export default function Dashboard() {
  const [slots, setSlots] = useState<any[]>([]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [slotsData, bookingsData] = await Promise.all([
          fetchWithAuth('/slots'),
          fetchWithAuth('/my-bookings'),
        ]);
        setSlots(slotsData);
        setBookings(bookingsData);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  if (loading) return <div className="text-center py-12">Loading...</div>;

  return (
    <div className="space-y-12">
      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Available Darshan Slots</h2>
        {slots.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center text-gray-500 border border-gray-100">
            No slots available at the moment. Please check back later.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {slots.map((slot) => (
              <div key={slot.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3 text-gray-700 mb-3">
                  <Calendar className="h-5 w-5 text-orange-500" />
                  <span className="font-medium">{slot.date}</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700 mb-3">
                  <Clock className="h-5 w-5 text-orange-500" />
                  <span>{slot.time}</span>
                </div>
                <div className="flex items-center gap-3 text-gray-700 mb-6">
                  <Users className="h-5 w-5 text-orange-500" />
                  <span>{slot.availableSeats} seats available</span>
                </div>
                <Link
                  to={`/book/${slot.id}`}
                  className="block w-full text-center bg-orange-50 text-orange-600 font-semibold py-2.5 rounded-xl hover:bg-orange-100 transition-colors"
                >
                  Book Now
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-2xl font-bold text-gray-900 mb-6">My Bookings</h2>
        {bookings.length === 0 ? (
          <div className="bg-white p-8 rounded-2xl text-center text-gray-500 border border-gray-100">
            You haven't made any bookings yet.
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100 text-sm font-medium text-gray-600">
                    <th className="p-4">Booking ID</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Time</th>
                    <th className="p-4">Tickets</th>
                    <th className="p-4">Status</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {bookings.map((booking) => (
                    <tr key={booking.id} className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50">
                      <td className="p-4 font-mono text-gray-500">#{booking.id}</td>
                      <td className="p-4 font-medium text-gray-900">{booking.date}</td>
                      <td className="p-4 text-gray-600">{booking.time}</td>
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
                        <Link
                          to={`/ticket/${booking.id}`}
                          className="text-orange-600 hover:text-orange-800 font-medium"
                        >
                          View Ticket
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
