import QRCode from 'qrcode';
import type { Profile } from '@/types/profile';

export const PROFILE_CARD_WIDTH = 1200;
export const PROFILE_CARD_HEIGHT = 756;

const roundedRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) => {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
};

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

const drawCoverImage = (
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) => {
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height,
  );
};

const fitText = (
  context: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  startSize: number,
  minimumSize: number,
) => {
  let size = startSize;
  while (size > minimumSize) {
    context.font = `700 ${size}px Arial`;
    if (context.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
};

export function profileCardUrl(profile: Pick<Profile, 'slug'>) {
  if (!profile.slug) throw new Error('Profilul nu are un link public pentru codul QR.');
  return `https://www.bluecard.ro/profil/${profile.slug}`;
}

async function createBaseCard() {
  const canvas = document.createElement('canvas');
  canvas.width = PROFILE_CARD_WIDTH;
  canvas.height = PROFILE_CARD_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas indisponibil.');

  const background = context.createLinearGradient(0, 0, canvas.width, canvas.height);
  background.addColorStop(0, '#0b2d4a');
  background.addColorStop(0.55, '#071727');
  background.addColorStop(1, '#020812');
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.globalAlpha = 0.09;
  context.strokeStyle = '#7dd3fc';
  context.lineWidth = 2;
  for (let x = -80; x < canvas.width + 80; x += 64) {
    context.beginPath();
    context.moveTo(x, 0);
    context.lineTo(x + 240, canvas.height);
    context.stroke();
  }
  context.globalAlpha = 1;

  context.strokeStyle = 'rgba(96,165,250,.65)';
  context.lineWidth = 5;
  roundedRect(context, 18, 18, canvas.width - 36, canvas.height - 36, 44);
  context.stroke();

  return { canvas, context };
}

export async function renderProfileCardFront(profile: Profile) {
  const { canvas, context } = await createBaseCard();

  context.fillStyle = '#fbbf24';
  context.font = '900 54px Arial';
  context.fillText('BC', 72, 92);
  context.fillStyle = '#f8fafc';
  context.font = '900 52px Arial';
  context.fillText('BLUE CARD', 162, 92);
  context.fillStyle = '#93c5fd';
  context.font = '600 22px Arial';
  context.fillText('PROFESIONIST ÎN CONSTRUCȚII', 165, 127);

  const status = profile.blue_card_active ? 'PROFIL VERIFICAT' : 'PROFIL DIGITAL';
  context.fillStyle = profile.blue_card_active ? '#34d399' : '#93c5fd';
  roundedRect(context, 72, 158, 255, 42, 21);
  context.fill();
  context.fillStyle = '#042f2e';
  context.font = '800 20px Arial';
  context.textAlign = 'center';
  context.fillText(status, 199, 186);
  context.textAlign = 'left';

  context.fillStyle = '#94a3b8';
  context.font = '600 22px Arial';
  context.fillText('NUME', 72, 274);
  fitText(context, profile.full_name, 700, 49, 28);
  context.fillStyle = '#ffffff';
  context.fillText(profile.full_name, 72, 331);

  context.fillStyle = '#94a3b8';
  context.font = '600 20px Arial';
  context.fillText('CALIFICARE', 72, 394);
  context.fillStyle = '#dbeafe';
  const profession =
    profile.profession ||
    (profile.account_category === 'company' ? 'Firmă de construcții' : 'Membru Blue Card');
  fitText(context, profession, 700, 31, 20);
  context.fillStyle = '#dbeafe';
  context.fillText(profession, 72, 438);

  context.fillStyle = '#94a3b8';
  context.font = '600 20px Arial';
  context.fillText('LOCALITATE', 72, 504);
  context.fillStyle = '#e2e8f0';
  context.font = '700 25px Arial';
  context.fillText(
    `${profile.city ? `${profile.city}, ` : ''}${profile.county}`,
    72,
    540,
  );

  const avatarX = 865;
  const avatarY = 148;
  const avatarSize = 245;
  roundedRect(context, avatarX, avatarY, avatarSize, avatarSize, 30);
  context.fillStyle = '#e2e8f0';
  context.fill();
  if (profile.avatar_url) {
    let avatar: HTMLImageElement;
    try {
      avatar = await loadImage(profile.avatar_url);
    } catch {
      throw new Error('Fotografia de profil nu a putut fi încărcată pentru card.');
    }
    context.save();
    roundedRect(context, avatarX, avatarY, avatarSize, avatarSize, 30);
    context.clip();
    drawCoverImage(context, avatar, avatarX, avatarY, avatarSize, avatarSize);
    context.restore();
  } else {
    context.fillStyle = '#2563eb';
    context.font = '900 72px Arial';
    context.textAlign = 'center';
    context.fillText(
      profile.full_name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase(),
      avatarX + avatarSize / 2,
      avatarY + 148,
    );
    context.textAlign = 'left';
  }

  const qr = await QRCode.toDataURL(profileCardUrl(profile), {
    width: 360,
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
  const qrImage = await loadImage(qr);
  context.fillStyle = '#ffffff';
  roundedRect(context, 884, 434, 208, 208, 22);
  context.fill();
  context.drawImage(qrImage, 899, 449, 178, 178);

  context.strokeStyle = 'rgba(148,163,184,.25)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(72, 616);
  context.lineTo(1128, 616);
  context.stroke();
  context.fillStyle = '#94a3b8';
  context.font = '500 19px Arial';
  context.fillText('ID PROFIL', 72, 666);
  context.fillStyle = '#60a5fa';
  context.font = '800 25px monospace';
  context.fillText(profile.user_id.slice(0, 8).toUpperCase(), 72, 704);
  context.fillStyle = '#cbd5e1';
  context.font = '500 20px Arial';
  context.fillText('Scanează pentru profilul public', 780, 694);

  return canvas;
}

export async function renderProfileCardBack(profile: Profile) {
  const { canvas, context } = await createBaseCard();

  context.fillStyle = '#fbbf24';
  context.font = '900 44px Arial';
  context.fillText('BLUE CARD', 72, 90);
  context.fillStyle = '#dbeafe';
  context.font = '700 26px Arial';
  context.fillText('Comunitate. Profesie. Încredere.', 72, 132);

  const paragraphs = [
    'Blue Card este un serviciu digital privat pentru profesioniști și firme din construcții.',
    'Profilul poate include meseria, portofoliul, informațiile de contact, lucrările și aprecierile primite. Verificarea internă nu este o autorizație oficială.',
    'Sindicatul Virtual este un spațiu comunitar cu cod de onoare, voturi, drept la replică și reguli de conduită. Nu este o organizație sindicală recunoscută legal.',
    'Scanează codul QR de pe față pentru a vedea profilul actual și pentru a verifica informațiile publicate.',
  ];

  let y = 222;
  for (const paragraph of paragraphs) {
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(86, y - 8, 5, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#dbeafe';
    context.font = '500 25px Arial';
    const words = paragraph.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const test = `${line}${word} `;
      if (context.measureText(test).width > 965 && line) {
        lines.push(line.trim());
        line = `${word} `;
      } else {
        line = test;
      }
    }
    lines.push(line.trim());
    lines.forEach((text) => {
      context.fillText(text, 108, y);
      y += 35;
    });
    y += 24;
  }

  context.strokeStyle = 'rgba(148,163,184,.3)';
  context.beginPath();
  context.moveTo(72, 650);
  context.lineTo(1128, 650);
  context.stroke();
  context.fillStyle = '#94a3b8';
  context.font = '500 18px Arial';
  context.fillText(`ID ${profile.user_id.slice(0, 8).toUpperCase()} · bluecard.ro`, 72, 690);
  context.textAlign = 'right';
  context.fillText('Serviciu digital neoficial · nu înlocuiește autorizațiile', 1128, 690);
  context.textAlign = 'left';

  return canvas;
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function printProfileCards(profile: Profile) {
  const popup = window.open('', '_blank', 'width=1000,height=700');
  if (!popup) throw new Error('Permite fereastra de printare pentru a continua.');
  try {
    const [front, back] = await Promise.all([
      renderProfileCardFront(profile),
      renderProfileCardBack(profile),
    ]);
    popup.document.write(`
    <html><head><title>Blue Card</title>
    <style>
      @page { size: 85.6mm 53.98mm; margin: 0; }
      body { margin: 0; }
      img { display: block; width: 85.6mm; height: 53.98mm; object-fit: cover; }
      img:first-child { break-after: page; }
    </style></head><body>
      <img src="${front.toDataURL('image/png')}" alt="Față card">
      <img src="${back.toDataURL('image/png')}" alt="Verso card">
    </body></html>
  `);
    popup.document.close();
    await Promise.all(Array.from(popup.document.images, (image) => image.decode()));
    popup.focus();
    popup.print();
  } catch (error) {
    popup.close();
    throw error;
  }
}
