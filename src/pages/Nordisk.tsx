import React, { useState, useEffect } from 'react';

interface FormDataType {
  nume: string;
  telefon: string;
  email: string;
  mesaj: string;
  serviciu: string;
}

export default function NordiskGrupPage() {
  const [mounted, setMounted] = useState<boolean>(false);
  const [status, setStatus] = useState<string>('');
  const [userEmail, setUserEmail] = useState<string>('');
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<FileList | null>(null);
  
  const [formData, setFormData] = useState<FormDataType>({
    nume: '',
    telefon: '',
    email: '',
    mesaj: '',
    serviciu: 'Constructii Case'
  });

  useEffect(() => {
    setMounted(true);
  }, []);
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ): void => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    setStatus('Mesajul a fost trimis cu succes către nordiskgrup@gmail.com!');
    setFormData({ nume: '', telefon: '', email: '', mesaj: '', serviciu: 'Constructii Case' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files);
    }
  };

  const handleUploadSubmit = (e: React.FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!selectedFile || selectedFile.length === 0) {
      setUploadStatus('Vă rugăm să selectați un fișier.');
      return;
    }
    setUploadStatus(`Fișierul "${selectedFile[0].name}" a fost încărcat cu succes!`);
    setSelectedFile(null);
  };

  const scrollToContact = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    const section = document.getElementById('contact');
    if (section) section.scrollIntoView({ behavior: 'smooth' });
  };

  const isAdmin = userEmail.toLowerCase().trim() === 'nordiskgrup@gmail.com';

  if (!mounted) return <div className="bg-gray-50 min-h-screen"></div>;
  return (
    <div className="bg-gray-50 min-h-screen font-sans text-gray-900">
      
      {/* HERO SECTION */}
      <section className="bg-slate-900 text-white py-20 px-6 text-center">
        <div className="max-w-4xl mx-auto">
          <span className="text-blue-400 font-bold uppercase text-xs tracking-wider">Companie Verificată</span>
          <h1 className="text-4xl md:text-5xl font-extrabold mt-2">Blue Card</h1>
          <p className="text-lg text-gray-300 mt-4 max-w-2xl mx-auto">
            Lucrări de construcții rezidențiale, nerezidențiale și finisaje structurale în București și Ilfov.
          </p>
          <button type="button" onClick={scrollToContact} className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-bold px-8 py-3 rounded-xl transition-all">
            Construiește cu noi
          </button>
        </div>
      </section>

      {/* SIMULATOR LOGIN */}
      <section className="bg-blue-50 border-b border-blue-100 py-3 px-6 text-center text-xs text-slate-600">
        <div className="max-w-xl mx-auto flex items-center gap-2 justify-center">
          <span>Testare email conectat:</span>
          <input type="email" placeholder="nordiskgrup@gmail.com" value={userEmail} onChange={(e) => setUserEmail(e.target.value)} className="border border-blue-200 px-2 py-1 rounded bg-white text-gray-900 w-48 text-xs focus:outline-none" />
          {isAdmin && <span className="text-green-600 font-bold">● Zona Admin Activă</span>}
        </div>
      </section>

      {/* PANOU ZONĂ UPLOAD */}
      {isAdmin && (
        <section className="max-w-4xl mx-auto my-6 p-6 bg-amber-50 border border-dashed border-amber-300 rounded-xl">
          <h2 className="text-base font-bold text-amber-900 mb-1">📁 Manager Încărcare Planuri / Documente</h2>
          <p className="text-xs text-amber-700 mb-4">Secțiune vizibilă exclusiv pentru administrator.</p>
          {uploadStatus && <div className="mb-3 p-2 bg-green-100 text-green-800 text-xs rounded">{uploadStatus}</div>}
          <form onSubmit={handleUploadSubmit} className="flex flex-col sm:flex-row gap-3 items-center bg-white p-4 rounded-lg border border-amber-100">
            <input type="file" onChange={handleFileChange} className="text-xs text-gray-500 cursor-pointer" />
            <button type="submit" disabled={!selectedFile} className={`text-xs font-bold px-4 py-2 rounded shadow ${selectedFile ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}>
              Încarcă Fișier
            </button>
          </form>
        </section>
      )}
      {/* DESPRE COMPANIE */}
      <section className="max-w-5xl mx-auto py-12 px-6 grid md:grid-cols-2 gap-8 items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 border-l-4 border-blue-600 pl-3">Identitate și Profesionalism</h2>
          <p className="text-gray-600 mt-3 text-sm leading-relaxed">
            Înființată în anul 2013 în București, **Blue Card** execută lucrări de construcții a clădirilor rezidențiale și nerezidențiale (CAEN 4120). Activăm în toate sectoarele din București și în Ilfov, garantând calitate.
          </p>
        </div>
        <div className="bg-slate-100 p-6 rounded-xl border border-gray-200 text-xs text-gray-600 space-y-2">
          <p>📌 **Zonă de Acoperire:** NATIONAL</p>
          <p>🛠️ **Activitate:** Clădiri rezidențiale, nerezidențiale și lucrări de finisare</p>
        </div>
      </section>

      {/* FORMULAR DE CONTACT */}
      <section id="contact" className="bg-slate-900 text-white py-12 px-6">
        <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8 items-start">
          <div>
            <h2 className="text-2xl font-bold">Trimite proiectul tău</h2>
            <p className="text-gray-400 mt-2 text-sm leading-relaxed mb-4">Solicitarea ta va fi transmisă instant direct către departamentul nostru de analiză.</p>
            <p className="text-xs text-gray-500">Email: <a href="mailto:nordiskgrup@gmail.com" className="text-blue-400 hover:underline">bluecardgrup@gmail.com</a></p>
          </div>
          <div className="bg-white text-gray-900 p-6 rounded-xl shadow-lg">
            {status && <div className="mb-3 p-2 bg-green-100 text-green-700 text-xs rounded">{status}</div>}
            <form onSubmit={handleSubmit} className="space-y-3">
              <input type="text" name="nume" required value={formData.nume} onChange={handleChange} className="w-full border p-2 rounded text-sm bg-gray-50 focus:outline-blue-500" placeholder="Nume Complet" />
              <div className="grid grid-cols-2 gap-2">
                <input type="tel" name="telefon" required value={formData.telefon} onChange={handleChange} className="w-full border p-2 rounded text-sm bg-gray-50 focus:outline-blue-500" placeholder="Telefon" />
                <input type="email" name="email" required value={formData.email} onChange={handleChange} className="w-full border p-2 rounded text-sm bg-gray-50 focus:outline-blue-500" placeholder="Email" />
              </div>
              <select name="serviciu" value={formData.serviciu} onChange={handleChange} className="w-full border p-2 rounded text-sm bg-gray-50 focus:outline-blue-500">
                <option value="Constructii Case">Construcții Rezidențiale</option>
                <option value="Cladiri Nerezidentiale">Clădiri Nerezidențiale</option>
                <option value="Finisaje">Finisaje Structurale</option>
              </select>
              <textarea name="mesaj" rows={3} required value={formData.mesaj} onChange={handleChange} className="w-full border p-2 rounded text-sm bg-gray-50 focus:outline-blue-500" placeholder="Descriere sumară proiect..." />
              <button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded text-sm transition-colors">Trimite</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
