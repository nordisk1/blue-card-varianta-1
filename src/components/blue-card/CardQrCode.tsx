import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface CardQrCodeProps {
  value: string;
  size?: number;
}

export default function CardQrCode({ value, size = 96 }: CardQrCodeProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div
      className="flex items-center justify-center rounded-xl bg-white p-1.5 shadow-lg shadow-brand-950/40"
      style={{ width: size, height: size }}
    >
      {dataUrl && <img src={dataUrl} alt="Cod QR Blue Card" width={size} height={size} className="rounded-md" />}
      {!dataUrl && !failed && <span className="text-xs text-slate-500">Se generează...</span>}
      {failed && <span className="px-2 text-center text-xs text-red-600">Codul QR nu a putut fi generat</span>}
    </div>
  );
}
