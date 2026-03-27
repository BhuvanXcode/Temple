import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchWithAuth } from '../services/api';
import { Calendar, Clock, CreditCard, CheckCircle2, Users } from 'lucide-react';

export default function BookingPage() {
  const { slotId } = useParams();
  const navigate = useNavigate();
  const [slot, setSlot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState<number | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'PENDING' | 'SUCCESS'>('PENDING');
  const [error, setError] = useState('');
  const [tickets, setTickets] = useState(1);

  useEffect(() => {
    const loadSlot = async () => {
      try {
        const slots = await fetchWithAuth('/slots');
        const foundSlot = slots.find((s: any) => s.id === parseInt(slotId || '0'));
        if (foundSlot) {
          setSlot(foundSlot);
        } else {
          setError('Slot not found or no longer available.');
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadSlot();
  }, [slotId]);

  const handleBook = async () => {
    try {
      const data = await fetchWithAuth('/book', {
        method: 'POST',
        body: JSON.stringify({ slotId: parseInt(slotId || '0'), tickets }),
      });
      setBookingId(data.bookingId);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handlePay = async () => {
    if (!bookingId) return;
    try {
      await fetchWithAuth('/pay', {
        method: 'POST',
        body: JSON.stringify({ bookingId }),
      });
      setPaymentStatus('SUCCESS');
      setTimeout(() => {
        navigate(`/ticket/${bookingId}`);
      }, 1500);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <div className="text-center py-12">Loading...</div>;
  if (error) return <div className="text-center py-12 text-red-600">{error}</div>;
  if (!slot) return null;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Confirm Booking</h2>
        
        <div className="bg-orange-50 rounded-xl p-6 mb-8 border border-orange-100">
          <div className="flex items-center gap-4 mb-4 text-orange-900">
            <Calendar className="h-6 w-6 text-orange-600" />
            <span className="text-lg font-medium">{slot.date}</span>
          </div>
          <div className="flex items-center gap-4 text-orange-900">
            <Clock className="h-6 w-6 text-orange-600" />
            <span className="text-lg font-medium">{slot.time}</span>
          </div>
        </div>

        {!bookingId ? (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Number of Tickets</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Users className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="number"
                  min="1"
                  max={slot.availableSeats}
                  value={tickets}
                  onChange={(e) => setTickets(parseInt(e.target.value) || 1)}
                  className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-colors"
                />
              </div>
              <p className="mt-2 text-sm text-gray-500">
                {slot.availableSeats} seats available for this slot.
              </p>
            </div>
            
            <button
              onClick={handleBook}
              disabled={tickets < 1 || tickets > slot.availableSeats}
              className="w-full bg-orange-600 text-white font-semibold py-4 rounded-xl hover:bg-orange-700 transition-colors shadow-sm text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Confirm Slot
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="bg-green-50 text-green-800 p-4 rounded-xl flex items-center gap-3 border border-green-100">
              <CheckCircle2 className="h-6 w-6 text-green-600" />
              <span className="font-medium">Slot confirmed! Booking ID: #{bookingId}</span>
            </div>
            
            {paymentStatus === 'PENDING' ? (
              <button
                onClick={handlePay}
                className="w-full bg-gray-900 text-white font-semibold py-4 rounded-xl hover:bg-gray-800 transition-colors shadow-sm text-lg flex items-center justify-center gap-2"
              >
                <CreditCard className="h-6 w-6" />
                Pay Now (Simulated)
              </button>
            ) : (
              <div className="bg-green-50 text-green-800 p-4 rounded-xl flex items-center justify-center gap-3 border border-green-100">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
                <span className="font-medium">Payment Successful! Redirecting...</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
