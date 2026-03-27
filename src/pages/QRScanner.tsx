import React, { useState, useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import jsQR from 'jsqr';
import { fetchWithAuth } from '../services/api';
import { CheckCircle2, XCircle, User, Calendar, Clock, Upload } from 'lucide-react';

export default function QRScanner() {
  const [scanResult, setScanResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processQRCodeData = async (decodedText: string) => {
    try {
      const data = JSON.parse(decodedText);
      if (data.type === 'temple-darshan-ticket' && data.bookingId) {
        setLoading(true);
        try {
          const booking = await fetchWithAuth(`/bookings/${data.bookingId}`);
          setScanResult(booking);
          setError('');
        } catch (err: any) {
          setError(err.message || 'Failed to fetch booking details');
          setScanResult(null);
        } finally {
          setLoading(false);
        }
      } else {
        setError('Invalid QR Code format');
        setScanResult(null);
      }
    } catch (err) {
      setError('Invalid QR Code');
      setScanResult(null);
    }
  };

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'reader',
      { fps: 10 },
      false
    );

    scanner.render(
      async (decodedText) => {
        scanner.pause(true);
        await processQRCodeData(decodedText);
      },
      (err) => {
        // Ignore scan errors
      }
    );

    return () => {
      scanner.clear().catch(console.error);
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) return;

        canvas.width = img.width;
        canvas.height = img.height;
        context.drawImage(img, 0, 0, img.width, img.height);

        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: "attemptBoth",
        });

        if (code) {
          processQRCodeData(code.data);
        } else {
          setError('No QR code found in the image. Please try a clearer screenshot.');
          setScanResult(null);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleScanAgain = () => {
    setScanResult(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    window.location.reload();
  };

  return (
    <div className="max-w-xl mx-auto space-y-8">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">Scan Ticket QR</h2>
        
        {!scanResult && !loading && (
          <div className="space-y-6">
            <div id="reader" className="w-full overflow-hidden rounded-xl border-2 border-dashed border-gray-300"></div>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-2 text-sm text-gray-500">OR</span>
              </div>
            </div>

            <div>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 mb-3 text-gray-400" />
                  <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Click to upload</span> a screenshot</p>
                  <p className="text-xs text-gray-500">PNG, JPG or JPEG</p>
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  accept="image/*"
                  onChange={handleFileUpload}
                  ref={fileInputRef}
                />
              </label>
            </div>
          </div>
        )}

        {loading && <div className="text-center py-12">Verifying ticket...</div>}

        {error && (
          <div className="mt-6 bg-red-50 text-red-800 p-6 rounded-xl border border-red-100 text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-bold mb-2">Invalid Ticket</h3>
            <p>{error}</p>
            <button onClick={handleScanAgain} className="mt-6 bg-red-600 text-white px-6 py-2 rounded-lg font-medium">Scan Again</button>
          </div>
        )}

        {scanResult && (
          <div className="mt-6 bg-green-50 text-green-900 p-6 rounded-xl border border-green-100">
            <div className="text-center mb-6">
              <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-xl font-bold">Valid Ticket</h3>
              <p className="text-green-700 font-medium">Booking #{scanResult.id}</p>
            </div>

            <div className="space-y-4 bg-white p-4 rounded-lg border border-green-100">
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-gray-400" />
                <span className="font-medium">{scanResult.userName}</span>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-5 w-5 text-gray-400" />
                <span>{scanResult.date}</span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 text-gray-400" />
                <span>{scanResult.time}</span>
              </div>
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-gray-400" />
                <span className="font-medium">{scanResult.tickets} {scanResult.tickets === 1 ? 'Person' : 'People'}</span>
              </div>
            </div>

            <div className="mt-6 text-center">
              <button onClick={handleScanAgain} className="bg-green-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors">
                Scan Next Ticket
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
