// ============================================================
// Yantrz — Printable Hardware QR Placard (Owner / Manager / Admin)
// ============================================================

"use client";

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { Printer, ArrowLeft, ShieldAlert, QrCode } from 'lucide-react';
import { useAppContext } from '@/lib/context';
import { generateResourceToken, generateQRCodeDataURL } from '@/lib/qr';

export default function ResourceQRPlacardPage() {
  const params = useParams();
  const router = useRouter();
  const resourceId = params?.id as string;

  const { resources, currentUser, isMounted } = useAppContext();
  const resource = resources.find((r) => r.id === resourceId) || resources[0];
  const canGenerateQR = Boolean(
    currentUser && ['owner', 'manager', 'admin'].includes(currentUser.role)
  );

  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (resource && canGenerateQR) {
      const token = generateResourceToken(resource.id);
      generateQRCodeDataURL(token).then((dataUrl) => {
        setQrDataUrl(dataUrl);
      });
    }
  }, [resource, canGenerateQR]);

  if (!isMounted || !resource) {
    return (
      <div className="min-h-screen bg-[#f2f3f5] flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-[#23272e] border-t-[#e0a82e] rounded-full animate-spin" />
      </div>
    );
  }

  if (!canGenerateQR) {
    return (
      <div className="min-h-screen bg-[#f2f3f5] text-[#23272e] flex items-center justify-center p-6 font-sans">
        <main className="max-w-md w-full bg-white border border-[#cfd5df] border-t-4 border-t-[#e0a82e] rounded-[3px] p-8 shadow-xs text-center space-y-5">
          <div className="w-11 h-11 mx-auto rounded-[3px] bg-[#23272e] text-[#e0a82e] flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-serif text-2xl font-semibold text-[#23272e]">
              Staff Access Required
            </h1>
            <p className="text-xs text-[#4b5360] leading-relaxed">
              Hardware QR placards can only be generated and printed by Equipment Owners, Lab Managers, or System Admins.
              To activate your reservation, scan the machine&apos;s physical placard on the Check-in &amp; Out page.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push('/checkin')}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#23272e] text-white text-xs font-semibold uppercase tracking-[0.06em] rounded-[3px] hover:bg-[#3a404a]"
            >
              <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
              Go to QR Check-in
            </button>
            <button
              type="button"
              onClick={() => router.push(`/resources/${resource.id}`)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#f8f9fa] border border-[#cfd5df] text-[#23272e] text-xs font-semibold uppercase tracking-[0.06em] rounded-[3px] hover:bg-[#e5e8ee]"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Resource
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f2f3f5] flex flex-col items-center justify-center p-6 print:p-0 print:bg-white font-sans">
      {/* Screen-Only Controls */}
      <div className="w-full max-w-md flex justify-between items-center mb-6 print:hidden">
        <button
          type="button"
          onClick={() => router.push(`/resources/${resource.id}`)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4b5360] hover:text-[#23272e]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to Resource
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#23272e] text-white font-semibold rounded-[3px] text-xs hover:bg-[#3a404a] shadow-xs transition"
        >
          <Printer className="w-3.5 h-3.5 text-[#e0a82e]" aria-hidden="true" />
          Print QR Placard
        </button>
      </div>

      {/* Printable Asset Badge Card */}
      <main className="bg-white rounded-[3px] border-2 border-[#23272e] border-t-4 border-t-[#e0a82e] p-8 max-w-md w-full shadow-lg print:shadow-none print:border-2 print:max-w-full text-center">
        {/* Header */}
        <div className="flex items-center justify-center gap-2 mb-4">
          <Image
            src="/logo.png"
            alt="Yantrz logo"
            width={32}
            height={32}
            className="w-8 h-8 rounded-[3px] object-contain bg-[#06090f] p-0.5"
          />
          <span className="font-serif text-xl font-bold text-[#23272e] tracking-tight">Yantrz</span>
        </div>

        <div className="bg-[#23272e] text-[#e0a82e] py-1 px-4 rounded-[3px] text-[10px] font-semibold uppercase tracking-widest inline-block mb-4">
          Official Equipment Access Placard
        </div>

        <h1 className="font-serif text-2xl font-bold text-[#23272e] leading-tight">
          {resource.name}
        </h1>
        <p className="text-xs font-semibold text-[#4b5360] mt-1">
          {resource.location}
        </p>

        {/* QR Code Container */}
        <div className="my-6 p-4 border-2 border-dashed border-[#c5cbd5] rounded-[3px] bg-[#f8f9fa] inline-block">
          {qrDataUrl ? (
            <Image
              src={qrDataUrl}
              alt={`Access QR Code for ${resource.name}`}
              width={224}
              height={224}
              unoptimized
              className="w-56 h-56 mx-auto object-contain"
            />
          ) : (
            <div className="w-56 h-56 flex items-center justify-center text-xs text-[#525a66]">
              Generating Placard QR...
            </div>
          )}
          <span className="text-[11px] font-mono text-[#4b5360] font-bold block mt-2">
            ID: {resource.id}
          </span>
        </div>

        {/* Scan Instructions */}
        <div className="text-left text-xs bg-[#f8f9fa] p-4 rounded-[3px] border border-[#cfd5df] space-y-2">
          <p className="font-semibold text-[#23272e]">How to Activate this Hardware:</p>
          <ol className="list-decimal list-inside space-y-1 text-[#4b5360] text-[11px] leading-relaxed">
            <li>Ensure you have a confirmed reservation via Yantrz.</li>
            <li>Open <strong>Yantrz &gt; Check-in &amp; Out</strong> on your device.</li>
            <li>Scan this visual placard code to begin pre-use inspection.</li>
            <li>Upload pre-use condition photo{resource.requires_supervisor ? ' and enter Supervisor PIN' : ''} to unlock.</li>
          </ol>
        </div>

        <div className="mt-6 pt-4 border-t border-[#e5e8ee] flex justify-between items-center text-[10px] text-[#525a66]">
          <span>Campus Safety Compliance Verified</span>
          <span className="font-mono">{resource.requires_supervisor ? 'SUPERVISOR PIN REQUIRED' : 'STANDARD ACCESS'}</span>
        </div>
      </main>
    </div>
  );
}
