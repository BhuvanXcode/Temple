import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchWithAuth } from '../services/api';
import { Calendar, Clock, User, CheckCircle2, ArrowLeft } from 'lucide-react';

export default function TicketPage() {
  const { bookingId } = useParams();
  const [ticket, setTicket] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadTicket = async () => {
      try {
        const data = await fetchWithAuth(`/bookings/${bookingId}`);
        setTicket(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadTicket();
  }, [bookingId]);

  if (loading) return <div className="text-center py-12">Loading...</div>;
  if (error) return <div className="text-center py-12 text-red-600">{error}</div>;
  if (!ticket) return null;

  return (
    <div className="max-w-md mx-auto">
      <Link to="/dashboard" className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-6 font-medium">
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>
      
      <div className="bg-white rounded-3xl shadow-lg border border-gray-100 overflow-hidden">
        <div className="bg-orange-600 p-8 text-center text-white">
          <h2 className="text-2xl font-bold mb-2">Temple Darshan Ticket</h2>
          <p className="text-orange-100 font-medium">Booking #{ticket.id}</p>
        </div>
        
        <div className="p-8 space-y-6">
          <div className="flex items-center gap-4 text-gray-700">
            <User className="h-6 w-6 text-orange-500" />
            <div>
              <p className="text-sm text-gray-500 font-medium">Devotee Name</p>
              <p className="font-semibold text-lg">{ticket.userName}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-gray-700">
            <Calendar className="h-6 w-6 text-orange-500" />
            <div>
              <p className="text-sm text-gray-500 font-medium">Date</p>
              <p className="font-semibold text-lg">{ticket.date}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-gray-700">
            <Clock className="h-6 w-6 text-orange-500" />
            <div>
              <p className="text-sm text-gray-500 font-medium">Time</p>
              <p className="font-semibold text-lg">{ticket.time}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-gray-700">
            <User className="h-6 w-6 text-orange-500" />
            <div>
              <p className="text-sm text-gray-500 font-medium">Tickets</p>
              <p className="font-semibold text-lg">{ticket.tickets} {ticket.tickets === 1 ? 'Person' : 'People'}</p>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <span className="text-gray-500 font-medium">Payment Status</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                <CheckCircle2 className="h-4 w-4" />
                {ticket.paymentStatus}
              </span>
            </div>
            
            {ticket.qrCode && (
              <div className="text-center mt-8 p-6 bg-gray-50 rounded-2xl border border-gray-100">
                <p className="text-sm text-gray-600 font-bold uppercase tracking-wider mb-4">Scan QR Code at Entry</p>
                <div className="bg-white p-4 inline-block rounded-2xl shadow-sm border border-gray-200">
                  <img src={ticket.qrCode} alt="Ticket QR Code" className="mx-auto w-56 h-56" />
                </div>
                <p className="text-xs text-gray-400 mt-4">Please keep this QR code ready for scanning</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
