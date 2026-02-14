
import React, { useState, useCallback } from 'react';
import { ImageState, AppMode, BrushSettings } from './types';
import { eraseFromImage } from './services/geminiService';
import ImageEditor from './components/ImageEditor';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.IDLE);
  const [imageState, setImageState] = useState<ImageState>({
    original: null,
    processed: null,
    isLoading: false,
    error: null
  });
  const [brushSettings, setBrushSettings] = useState<BrushSettings>({
    size: 40,
    color: '#ef4444'
  });
  const [prompt, setPrompt] = useState("Remova o objeto em destaque vermelho e restaure o fundo de forma realista.");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setImageState({
          ...imageState,
          original: event.target?.result as string,
          processed: null,
          error: null
        });
        setMode(AppMode.EDITING);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleProcessImage = async (maskedImage: string) => {
    setMode(AppMode.PROCESSING);
    setImageState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await eraseFromImage(maskedImage, prompt);
      setImageState(prev => ({
        ...prev,
        processed: result,
        isLoading: false
      }));
      setMode(AppMode.RESULT);
    } catch (err: any) {
      setImageState(prev => ({
        ...prev,
        isLoading: false,
        error: "Erro ao processar imagem. Tente uma pincelada menor ou verifique sua conexão."
      }));
      setMode(AppMode.EDITING);
    }
  };

  const reset = () => {
    setImageState({
      original: null,
      processed: null,
      isLoading: false,
      error: null
    });
    setMode(AppMode.IDLE);
  };

  const downloadImage = () => {
    if (!imageState.processed) return;
    const link = document.createElement('a');
    link.href = imageState.processed;
    link.download = `magic-eraser-${Date.now()}.png`;
    link.click();
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-950">
      {/* Header */}
      <header className="h-16 border-b border-zinc-900 flex items-center px-6 justify-between bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="flex items-center gap-2" onClick={reset} style={{ cursor: 'pointer' }}>
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-white">
              <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.9-9.9c1-1 2.5-1 3.4 0l4.3 4.3c1 1 1 2.5 0 3.4L10.5 21c-1 1-2.5 1-3.4 0Z"/><path d="m22 21-8.2-.1"/><path d="m18 12-4.8 4.8"/>
            </svg>
          </div>
          <span className="text-xl font-bold tracking-tight text-white">MagicEraser<span className="text-indigo-500">AI</span></span>
        </div>
        
        {mode === AppMode.RESULT && (
          <div className="flex gap-3">
             <button 
              onClick={() => setMode(AppMode.EDITING)}
              className="px-4 py-2 text-sm font-medium text-zinc-300 hover:text-white transition-colors"
            >
              Editar Novamente
            </button>
            <button 
              onClick={downloadImage}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-semibold transition-all shadow-lg shadow-indigo-500/20"
            >
              Baixar Resultado
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        
        {mode === AppMode.IDLE && (
          <div className="max-w-xl w-full text-center space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="space-y-4">
              <h1 className="text-5xl font-extrabold text-white leading-tight">
                Apague o indesejado <br/>
                <span className="text-indigo-500">em segundos.</span>
              </h1>
              <p className="text-zinc-400 text-lg max-w-md mx-auto">
                Remova pessoas, objetos ou imperfeições de suas fotos usando o poder da inteligência artificial de última geração.
              </p>
            </div>

            <div className="relative group">
              <label className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed border-zinc-800 rounded-3xl cursor-pointer bg-zinc-900/50 hover:bg-zinc-900 hover:border-indigo-500/50 transition-all duration-300 group">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <div className="w-16 h-16 mb-4 bg-zinc-800 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <svg className="w-8 h-8 text-zinc-400 group-hover:text-indigo-500" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
                      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"/>
                    </svg>
                  </div>
                  <p className="mb-2 text-sm text-zinc-300 font-semibold">Clique para fazer upload</p>
                  <p className="text-xs text-zinc-500">PNG, JPG ou WEBP (Max. 10MB)</p>
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
              </label>
            </div>
            
            <div className="flex items-center justify-center gap-8 pt-4">
               <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold text-white">100%</span>
                  <span className="text-xs text-zinc-500 uppercase tracking-widest">Gratuito</span>
               </div>
               <div className="w-px h-8 bg-zinc-800"></div>
               <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold text-white">AI</span>
                  <span className="text-xs text-zinc-500 uppercase tracking-widest">Avançada</span>
               </div>
               <div className="w-px h-8 bg-zinc-800"></div>
               <div className="flex flex-col items-center">
                  <span className="text-2xl font-bold text-white">HD</span>
                  <span className="text-xs text-zinc-500 uppercase tracking-widest">Qualidade</span>
               </div>
            </div>
          </div>
        )}

        {mode === AppMode.EDITING && imageState.original && (
          <ImageEditor 
            imageUrl={imageState.original}
            brushSettings={brushSettings}
            onSaveMask={handleProcessImage}
            onCancel={reset}
          />
        )}

        {mode === AppMode.PROCESSING && (
          <div className="flex flex-col items-center gap-6 animate-pulse">
            <div className="w-20 h-20 border-4 border-indigo-500/20 border-t-indigo-500 rounded-full animate-spin"></div>
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-bold text-white">A mágica está acontecendo...</h2>
              <p className="text-zinc-400">Removendo detalhes e reconstruindo o fundo.</p>
            </div>
            <div className="max-w-md w-full bg-zinc-900 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-600 h-full w-2/3 animate-[loading_2s_ease-in-out_infinite]"></div>
            </div>
            <style>{`
              @keyframes loading {
                0% { transform: translateX(-100%); }
                100% { transform: translateX(200%); }
              }
            `}</style>
          </div>
        )}

        {mode === AppMode.RESULT && imageState.processed && (
          <div className="flex flex-col items-center gap-8 w-full max-w-5xl animate-in zoom-in-95 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
              <div className="space-y-3">
                <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Original</span>
                <div className="rounded-2xl overflow-hidden border border-zinc-800 shadow-xl bg-zinc-900 aspect-video md:aspect-auto">
                   <img src={imageState.original!} alt="Original" className="w-full h-full object-contain" />
                </div>
              </div>
              <div className="space-y-3">
                <span className="text-xs font-bold text-indigo-500 uppercase tracking-widest">Resultado AI</span>
                <div className="rounded-2xl overflow-hidden border border-indigo-500/30 shadow-2xl shadow-indigo-500/10 bg-zinc-900 aspect-video md:aspect-auto relative group">
                   <img src={imageState.processed!} alt="Processado" className="w-full h-full object-contain" />
                </div>
              </div>
            </div>

            <div className="flex gap-4">
               <button 
                  onClick={reset}
                  className="px-8 py-3 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl font-bold transition-all"
               >
                 Nova Imagem
               </button>
               <button 
                  onClick={downloadImage}
                  className="px-10 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-indigo-500/25 flex items-center gap-2"
               >
                 <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
                 Salvar Foto
               </button>
            </div>
          </div>
        )}

        {imageState.error && (
          <div className="mt-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm flex items-center gap-3">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
            {imageState.error}
          </div>
        )}
      </main>

      <footer className="py-6 px-6 text-center text-zinc-600 text-sm border-t border-zinc-900">
        &copy; {new Date().getFullYear()} Magic Eraser AI • Desenvolvido com Gemini 2.5
      </footer>
    </div>
  );
};

export default App;
