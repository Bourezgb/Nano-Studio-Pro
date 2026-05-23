import React, { useState, useRef, useEffect } from 'react';
import { Vibe, AspectRatio, GeneratedPrompt, TextPlacement, LogoPlaceholder, ImageType, HistoryItem } from './types.js';
import VibeSelector from './components/VibeSelector.jsx';
import { 
  Camera, 
  History as HistoryIcon, 
  Image as ImageIcon, 
  Send, 
  Copy, 
  Check, 
  RefreshCw, 
  ArrowLeft, 
  Download,
  Trash2,
  FileText,
  Layout,
  Type as TypeIcon,
  Sparkles,
  HelpCircle,
  Clock,
  ChevronRight
} from 'lucide-react';
import { cn } from './lib/utils.js';

enum Step {
  INPUT_ARTICLE = 1,
  REFINEMENT = 2,
  FINAL_RESULT = 3
}

const IMAGE_TYPE_LABELS: Record<ImageType, string> = {
  [ImageType.REALISTIC]: 'واقعية صحفية (Journalistic Realism)',
  [ImageType.THREE_D]: 'ريندر رقمي نخبوي (3D Elite)',
  [ImageType.EXPRESSIVE]: 'تعبيري سيميائي فني',
  [ImageType.CYBERPUNK]: 'تقني / سايبربانك مستقبلي',
  [ImageType.ABSTRACT]: 'تجريدي مفاهيمي عميق',
  [ImageType.ILLUSTRATION]: 'رسم صحفي مودرن',
  [ImageType.CINEMATIC_PHOTO]: 'لقطة سينمائية (Anamorphic)'
};

const TEXT_PLACEMENT_LABELS: Record<TextPlacement, string> = {
  [TextPlacement.TOP]: 'أعلى المركز',
  [TextPlacement.CENTER]: 'قلب المشهد',
  [TextPlacement.BOTTOM]: 'أسفل المركز',
  [TextPlacement.LEFT]: 'يسار المشهد',
  [TextPlacement.RIGHT]: 'يمين المشهد',
  [TextPlacement.NONE]: 'بدون نص'
};

const LOGO_PLACEHOLDER_LABELS: Record<LogoPlaceholder, string> = {
  [LogoPlaceholder.TOP_RIGHT]: 'أعلى اليمين',
  [LogoPlaceholder.TOP_LEFT]: 'أعلى اليسار',
  [LogoPlaceholder.BOTTOM_RIGHT]: 'أسفل اليمين',
  [LogoPlaceholder.BOTTOM_LEFT]: 'أسفل اليسار'
};

const ASPECT_RATIO_CONFIG: Record<AspectRatio, { label: string, platform: string, icon: string, class: string }> = {
  [AspectRatio.LANDSCAPE]: { label: 'عرض المقالات', platform: 'ويب / يوتيوب', icon: '🖥️', class: 'aspect-[16/9]' },
  [AspectRatio.SQUARE]: { label: 'مربع متوافق', platform: 'فيسبوك / إنستغرام', icon: '🟦', class: 'aspect-square' },
  [AspectRatio.PORTRAIT]: { label: 'بورتريه طولي', platform: 'فيسبوك بوست', icon: '📱', class: 'aspect-[4/5]' },
  [AspectRatio.STORY]: { label: 'عمودي كامل', platform: 'ستوري / تيك توك', icon: '🎞️', class: 'aspect-[9/16]' },
  [AspectRatio.WIDE]: { label: 'بانورامي سينمائي', platform: 'تغطيات خاصة', icon: '🖼️', class: 'aspect-[21/9]' }
};

const App: React.FC = () => {
  const [step, setStep] = useState<Step>(Step.INPUT_ARTICLE);
  const [rawArticle, setRawArticle] = useState('');
  
  const [headline, setHeadline] = useState('');
  const [extraDetails, setExtraDetails] = useState('');
  const [userAdditions, setUserAdditions] = useState('');
  const [imageType, setImageType] = useState<ImageType>(ImageType.REALISTIC);
  const [vibe, setVibe] = useState<Vibe>(Vibe.SERIOUS);
  const [hookWord, setHookWord] = useState('');
  const [suggestedHooks, setSuggestedHooks] = useState<string[]>([]);
  
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(AspectRatio.LANDSCAPE);
  const [textPlacement, setTextPlacement] = useState<TextPlacement>(TextPlacement.CENTER);
  const [logoPlaceholder, setLogoPlaceholder] = useState<LogoPlaceholder>(LogoPlaceholder.TOP_RIGHT);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedData, setGeneratedData] = useState<GeneratedPrompt | null>(null);
  const [finalImage, setFinalImage] = useState<string | null>(null);
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<'report' | 'json' | 'history'>('report');
  
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load history from LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem('echorouk_history_items');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse history:", e);
      }
    }
  }, []);

  // Save history to LocalStorage
  const saveHistory = (items: HistoryItem[]) => {
    setHistory(items);
    localStorage.setItem('echorouk_history_items', JSON.stringify(items));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 8 * 1024 * 1024) {
        setError("حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 8 ميجابايت.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result as string);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleStartAnalysis = async () => {
    if (!rawArticle.trim()) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleText: rawArticle })
      });
      
      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || "فشل التحليل");
      }

      setHeadline(data.headline || '');
      setExtraDetails(data.extraDetails || '');
      setVibe(data.vibe || Vibe.SERIOUS);
      setImageType(data.imageType || ImageType.REALISTIC);
      setSuggestedHooks(data.suggestedHooks || []);
      setHookWord(data.recommendedHookWord || data.suggestedHooks?.[0] || '');
      setStep(Step.REFINEMENT);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "حدث خطأ غير متوقع أثناء معالجة المقال وتفكيكه.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleFinalGenerate = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/generate-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          headline,
          vibe,
          aspectRatio,
          textPlacement,
          logoPlaceholder,
          imageType,
          extraDetails,
          hookWord,
          base64Image: selectedImage || undefined,
          userAdditions
        })
      });

      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || "فشل توليد البرومبت");
      }

      setGeneratedData(data);
      setFinalImage(null); // Reset previous image for new results
      setStep(Step.FINAL_RESULT);
      setActiveTab('report');

      // Append to local history
      const newHistoryItem: HistoryItem = {
        id: Math.random().toString(36).substring(2, 11),
        timestamp: Date.now(),
        article: rawArticle,
        analysis: {
          headline,
          extraDetails,
          vibe,
          imageType,
          suggestedHooks,
          recommendedHookWord: hookWord
        },
        promptData: data
      };
      saveHistory([newHistoryItem, ...history]);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "فشل الاتصال بمهندس الإنتاج لبناء المخطط البصري.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateImage = async () => {
    if (!generatedData) return;
    setIsGeneratingImage(true);
    setError(null);
    try {
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: generatedData.finalPrompt,
          aspectRatio
        })
      });

      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || "فشل توليد الصورة");
      }

      setFinalImage(data.imageUrl);

      // Save generated image back into the latest history item
      if (history.length > 0) {
        const updatedHistory = [...history];
        updatedHistory[0].finalImage = data.imageUrl;
        saveHistory(updatedHistory);
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "توقف محرك التوليد أو لم يتم العثور على صورة صالحة.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const copyToClipboard = (content: string) => {
    navigator.clipboard.writeText(content);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = history.filter(item => item.id !== id);
    saveHistory(filtered);
  };

  return (
    <div className="min-h-screen p-4 md:p-10 flex flex-col items-center max-w-[1600px] mx-auto overflow-x-hidden selection:bg-orange-500/30 selection:text-orange-500">
      
      {/* Dynamic Ambient Blur Backgrounds */}
      <div className="fixed top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-orange-500/5 blur-[120px] pointer-events-none -z-10" />
      <div className="fixed bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-yellow-500/5 blur-[120px] pointer-events-none -z-10" />

      {/* Header section */}
      <header className="w-full text-center mb-16 relative">
        <div className="flex items-center justify-center gap-6 mb-6 group cursor-default">
          <div className="bg-echorouk-orange p-5 rounded-[2rem] shadow-2xl shadow-orange-500/20 -rotate-3 group-hover:rotate-0 transition-all duration-500 ease-out flex items-center justify-center">
            <Camera size={42} className="text-white" />
          </div>
          <h1 className="text-6xl md:text-8xl font-black tracking-tighter text-white uppercase select-none font-noto-arabic">
             نـانو <span className="echorouk-orange">ستـوديو</span>
          </h1>
        </div>
        
        <p className="text-neutral-400 text-lg md:text-xl max-w-4xl mx-auto font-medium tracking-tight leading-relaxed">
          نظام الشروق أونلاين الكامل لقرصنة سيميائيات الأخبار وإنتاج المشاهد البصرية والرسومات الصحفية فائقة الجودة.
        </p>

        {/* Global Error Banner */}
        {error && (
          <div className="mt-8 max-w-4xl mx-auto p-5 bg-red-950/40 border border-red-500/30 rounded-2xl text-red-400 text-base font-bold flex items-center justify-center gap-3 animate-pulse">
            <span>🚨</span>
            <span>{error}</span>
          </div>
        )}

        {/* Workflow steps state mapping */}
        <div className="flex items-center justify-center mt-12 gap-4 md:gap-12">
           <StepBadge active={step >= 1} number={1} label="تفكيك المقال" icon={<FileText size={20} />} />
           <div className={cn("h-[2px] w-12 md:w-24 rounded-full transition-all duration-1000", step >= 2 ? 'bg-orange-500 shadow-[0_0_15px_rgba(243,112,33,0.5)]' : 'bg-neutral-900')} />
           <StepBadge active={step >= 2} number={2} label="الهندسة التفصيلية" icon={<Layout size={20} />} />
           <div className={cn("h-[2px] w-12 md:w-24 rounded-full transition-all duration-1000", step >= 3 ? 'bg-orange-500 shadow-[0_0_15px_rgba(243,112,33,0.5)]' : 'bg-neutral-900')} />
           <StepBadge active={step >= 3} number={3} label="تقرير الإنتاج" icon={<Sparkles size={20} />} />
        </div>
      </header>

      {/* Main Container */}
      <main className="w-full max-w-7xl">
        
        {/* Step 1: Input Article Area */}
        {step === Step.INPUT_ARTICLE && (
          <div className="p-8 md:p-14 bg-neutral-950/60 border border-neutral-900 rounded-[3rem] shadow-[0_45px_100px_rgba(0,0,0,0.8)] relative overflow-hidden">
            <div className="flex justify-between items-center mb-8 flex-row-reverse border-b border-neutral-900 pb-6">
              <h2 className="text-3xl font-black text-right echorouk-orange tracking-tight flex items-center gap-3">
                <FileText className="text-orange-500" /> تحليل المحتوى الصحفي
              </h2>
              {history.length > 0 && (
                <button 
                  onClick={() => {
                    setStep(Step.FINAL_RESULT);
                    setGeneratedData(history[0].promptData);
                    setFinalImage(history[0].finalImage || null);
                    setActiveTab('history');
                  }}
                  className="px-6 py-2.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 font-bold rounded-full text-sm transition-all flex items-center gap-2"
                >
                  <HistoryIcon size={16} /> السجل الأخير ({history.length})
                </button>
              )}
            </div>
            
            <p className="text-neutral-400 text-right mb-8 text-lg font-medium leading-relaxed max-w-4xl mr-auto">
              انسخ وألصق المقال، النص الصحفي، أو الخبر العاجل هنا. وسيتكفل المساعد الذكي بتشريح المضامين واستخلاص كود المشهد وسيميائية التعبير المناسبة.
            </p>

            <textarea
              dir="rtl"
              className="w-full h-80 bg-neutral-950 border border-neutral-800 rounded-[2rem] p-8 text-white text-xl focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none transition-all placeholder:text-neutral-700 text-right leading-relaxed font-medium shadow-inner"
              placeholder="ضع الخبر أو مقتطف المقال الصحفي هنا لفك شفرته البصرية..."
              value={rawArticle}
              onChange={(e) => setRawArticle(e.target.value)}
            />

            <button
              type="button"
              disabled={isLoading || !rawArticle.trim()}
              onClick={handleStartAnalysis}
              className="w-full mt-10 py-5 rounded-[2rem] font-black text-2xl transition-all flex items-center justify-center gap-4 bg-white text-black hover:bg-echorouk-orange hover:text-white disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-black cursor-pointer shadow-lg active:scale-[0.99]"
            >
              {isLoading ? (
                <>
                  <RefreshCw size={24} className="animate-spin" />
                  <span>جاري التشريح وتوزيع سيميائيات المشهد...</span>
                </>
              ) : (
                <>
                  <Send size={24} />
                  <span>بدء المعالجة والتشريح السيميائي</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Step 2: Custom Engineering & Fine-tuning */}
        {step === Step.REFINEMENT && (
          <div className="space-y-10">
            <div className="bg-neutral-950/60 border border-neutral-900 p-8 md:p-12 rounded-[3.5rem] shadow-2xl relative">
              
              <div className="flex flex-col md:flex-row-reverse justify-between items-start md:items-center gap-6 mb-10 border-b border-neutral-900 pb-8">
                <h2 className="text-3xl font-black text-right echorouk-orange tracking-tight">تخصيص الخيارات والهندسة البصرية</h2>
                <button 
                  onClick={() => setStep(Step.INPUT_ARTICLE)} 
                  className="text-neutral-500 hover:text-white font-bold text-lg flex items-center gap-3 transition-colors cursor-pointer"
                >
                  <ArrowLeft size={18} /> العودة وتعديل المدخلات
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 text-right" dir="rtl">
                
                {/* Right Column: Key details */}
                <div className="space-y-8">
                   <section>
                      <Label text="الفكرة الجوهرية (Headline Concept)" />
                      <input 
                        className="w-full bg-black border border-neutral-800 rounded-2xl p-5 text-white font-black text-xl outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-inner" 
                        value={headline} 
                        onChange={(e) => setHeadline(e.target.value)} 
                      />
                   </section>

                   <section>
                      <Label text="عناصر بصرية مخصصة مطلوبة (User Additions)" />
                      <textarea 
                        className="w-full h-28 bg-black border border-neutral-800 rounded-2xl p-5 text-orange-500 text-lg outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-inner leading-relaxed" 
                        placeholder="أضف هنا أي عناصر أو رموز معينة (صقر، علم، مبنى، سيارة إسعاف) تريد دمجها كعنصر طاغ..."
                        value={userAdditions} 
                        onChange={(e) => setUserAdditions(e.target.value)} 
                      />
                   </section>
                   
                   <section>
                      <Label text="المرجع البصري (Reference Image Mode)" />
                      <div className="relative group">
                        <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                        <div 
                          onClick={() => fileInputRef.current?.click()}
                          className={cn(
                            "w-full h-44 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center cursor-pointer overflow-hidden relative",
                            selectedImage ? 'border-orange-500 bg-orange-500/5 shadow-[0_0_20px_rgba(243,112,33,0.1)]' : 'border-neutral-800 hover:border-neutral-600 bg-black/40'
                          )}
                        >
                          {selectedImage ? (
                            <img src={selectedImage} alt="Reference" className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-center p-6 flex flex-col items-center gap-2">
                               <Camera size={36} className="text-neutral-500 animate-pulse" />
                               <span className="text-neutral-400 text-sm font-bold">انقر لرفع صورة مرجعية مرافقة للخبر</span>
                               <span className="text-neutral-600 text-xs font-semibold">بحد أقصى 8 ميجابايت (JPG/PNG)</span>
                            </div>
                          )}
                          {selectedImage && (
                            <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                               <button 
                                 type="button"
                                 onClick={(e) => { e.stopPropagation(); setSelectedImage(null); }} 
                                 className="bg-red-500/80 hover:bg-red-600 text-white px-5 py-2.5 rounded-full text-sm font-black transition-transform scale-95 hover:scale-100 flex items-center gap-2"
                               >
                                 <Trash2 size={16} /> إلغاء المرجع
                               </button>
                            </div>
                          )}
                        </div>
                      </div>
                   </section>

                   <section>
                      <Label text="الأبعاد والنسبة المستهدفة (Aspect Ratio)" />
                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                        {(Object.keys(ASPECT_RATIO_CONFIG) as AspectRatio[]).map(r => (
                          <button
                            key={r}
                            type="button"
                            onClick={() => setAspectRatio(r)}
                            className={cn(
                              "flex flex-col items-center justify-center p-4 rounded-xl border transition-all cursor-pointer",
                              aspectRatio === r 
                                ? 'border-orange-500 bg-orange-500/10 shadow-lg shadow-orange-500/5' 
                                : 'border-neutral-800 bg-black/20 hover:border-neutral-700'
                            )}
                          >
                            <span className="text-base font-black text-white">{ASPECT_RATIO_CONFIG[r].label}</span>
                            <span className="text-xs text-neutral-500 mt-1">{ASPECT_RATIO_CONFIG[r].platform} ({r})</span>
                          </button>
                        ))}
                      </div>
                   </section>
                </div>

                {/* Left Column: Stylings & Context */}
                <div className="space-y-8">
                   <section>
                      <Label text="كلمة الهوك البارزة (Arabic Text Overlay)" />
                      <div className="flex flex-wrap gap-2.5 mb-4 justify-end">
                        {suggestedHooks.map(h => (
                          <button 
                            key={h} 
                            type="button"
                            onClick={() => setHookWord(h)} 
                            className={cn(
                              "px-4 py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer",
                              hookWord === h 
                                ? 'bg-orange-500/20 text-orange-500 border-orange-500/50 shadow-md' 
                                : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                            )}
                          >
                            {h}
                          </button>
                        ))}
                        <button 
                          type="button"
                          onClick={() => setHookWord('')} 
                          className={cn(
                            "px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                            hookWord === '' 
                              ? 'bg-red-500/20 text-red-500 border-red-500/50' 
                              : 'bg-neutral-900 text-neutral-500 border-neutral-800'
                          )}
                        >
                          بدون نص مرافق
                        </button>
                      </div>
                      <input 
                        dir="rtl" 
                        className="w-full bg-black border border-neutral-800 rounded-2xl p-5 text-orange-500 font-extrabold text-2xl text-right outline-none focus:border-orange-500 shadow-inner" 
                        value={hookWord} 
                        onChange={(e) => setHookWord(e.target.value)} 
                        placeholder="أدخل كلمة هوك مخصصة هنا..." 
                      />
                   </section>

                   <section>
                      <Label text="سياق البيئة والعمق البصري" />
                      <textarea 
                        dir="rtl" 
                        className="w-full h-24 bg-black border border-neutral-800 rounded-2xl p-5 text-white text-base leading-relaxed outline-none focus:border-orange-500 shadow-inner" 
                        value={extraDetails} 
                        onChange={(e) => setExtraDetails(e.target.value)} 
                      />
                   </section>

                   <section>
                     <Label text="التوجه والنمط الفني الرئيسي (Artwork Style)" />
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                       {(Object.keys(IMAGE_TYPE_LABELS) as ImageType[]).map(t => (
                         <button 
                           key={t} 
                           type="button"
                           onClick={() => setImageType(t)} 
                           className={cn(
                             "p-4 rounded-xl border text-right transition-all text-sm font-semibold flex items-center justify-between cursor-pointer",
                             imageType === t 
                               ? 'border-orange-500 bg-orange-500/10 text-white shadow-md' 
                               : 'border-neutral-800 text-neutral-400 hover:border-neutral-700 bg-black/20'
                           )}
                         >
                           <div className={cn("w-3 h-3 rounded-full", imageType === t ? 'bg-orange-500' : 'bg-neutral-800')} />
                           <span>{IMAGE_TYPE_LABELS[t]}</span>
                         </button>
                       ))}
                     </div>
                   </section>

                   <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <section>
                         <Label text="تموضع وتوطين الهوك" />
                         <select 
                           value={textPlacement} 
                           onChange={e => setTextPlacement(e.target.value as TextPlacement)} 
                           className="w-full bg-black border border-neutral-800 rounded-2xl p-4 text-white text-base outline-none cursor-pointer text-center font-bold"
                         >
                           {Object.values(TextPlacement).map(v => <option key={v} value={v}>{TEXT_PLACEMENT_LABELS[v]}</option>)}
                         </select>
                      </section>
                      <section>
                         <Label text="حماية الشعار الصحفي (Safety margin)" />
                         <select 
                           value={logoPlaceholder} 
                           onChange={e => setLogoPlaceholder(e.target.value as LogoPlaceholder)} 
                           className="w-full bg-black border border-neutral-800 rounded-2xl p-4 text-white text-base outline-none cursor-pointer text-center font-bold"
                         >
                           {Object.values(LogoPlaceholder).map(v => <option key={v} value={v}>{LOGO_PLACEHOLDER_LABELS[v]}</option>)}
                         </select>
                      </section>
                   </div>
                </div>
              </div>

              {/* Dynamic Emotional Mood Vibe Selector */}
              <div className="mt-12 pt-8 border-t border-neutral-900">
                <Label text="المزاج العاطفي الجوهري للمشهد البصري (Atmosphere Core Vibe)" />
                <VibeSelector selected={vibe} onSelect={setVibe} />
              </div>

              {/* Processing Actions */}
              <button 
                type="button"
                disabled={isLoading} 
                onClick={handleFinalGenerate} 
                className="w-full mt-12 py-6 rounded-[2rem] bg-orange-500 text-white font-black text-2xl shadow-xl shadow-orange-500/10 hover:bg-orange-600 transition-all cursor-pointer active:scale-[0.99] flex items-center justify-center gap-3 group"
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={24} className="animate-spin" />
                    <span>جاري هندسة الفضاء والرموز والسياق البصري...</span>
                  </>
                ) : (
                  <>
                    <span>إنتاج التقرير البصري والمخطط الفني</span>
                    <ChevronRight size={24} className="rotate-180 animate-bounce-horizontal" />
                  </>
                )}
              </button>

            </div>
          </div>
        )}

        {/* Step 3: Production Report & Generator Output */}
        {step === Step.FINAL_RESULT && generatedData && (
          <div className="space-y-12 animate-in fade-in duration-500">
            <div className="bg-neutral-950 border border-neutral-900 rounded-[3rem] overflow-hidden shadow-2xl relative">
              
              {/* Report Tab Section */}
              <div className="bg-neutral-900/60 p-6 flex flex-col md:flex-row-reverse items-center justify-between gap-6 border-b border-neutral-900">
                
                {/* Right: Tabs switcher */}
                <div className="flex flex-wrap items-center justify-center gap-3" dir="rtl">
                  <button 
                    onClick={() => setActiveTab('report')} 
                    className={cn(
                      "px-6 py-3 rounded-full text-base font-black transition-all flex items-center gap-2 cursor-pointer",
                      activeTab === 'report' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                    )}
                  >
                    <FileText size={18} /> التقرير السيميائي
                  </button>
                  <button 
                    onClick={() => setActiveTab('json')} 
                    className={cn(
                      "px-6 py-3 rounded-full text-base font-black transition-all flex items-center gap-2 cursor-pointer",
                      activeTab === 'json' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                    )}
                  >
                    <TypeIcon size={18} /> الكود التفصيلي
                  </button>
                  <button 
                    onClick={() => setActiveTab('history')} 
                    className={cn(
                      "px-6 py-3 rounded-full text-base font-black transition-all flex items-center gap-2 cursor-pointer",
                      activeTab === 'history' ? 'bg-white text-black' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                    )}
                  >
                    <HistoryIcon size={18} /> السجل ({history.length})
                  </button>
                </div>

                {/* Left: Functional Action Triggers */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={handleCreateImage} 
                    disabled={isGeneratingImage} 
                    className="px-6 py-3.5 bg-orange-500 hover:bg-orange-600 text-white font-extrabold rounded-full transition-all text-base flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                     {isGeneratingImage ? <RefreshCw size={18} className="animate-spin" /> : <Sparkles size={18} />}
                     {isGeneratingImage ? 'جاري توليد الصورة...' : 'توليد الصورة بذكاء'}
                  </button>
                  
                  <button 
                    onClick={() => copyToClipboard(generatedData.finalPrompt)} 
                    className="px-6 py-3.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-white font-extrabold rounded-full transition-all text-base flex items-center gap-2 cursor-pointer"
                  >
                    {isCopied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
                    <span>{isCopied ? 'تم نسخ البرومبت!' : 'نسخ برومبت المحرك'}</span>
                  </button>

                  <button 
                    onClick={() => setStep(Step.REFINEMENT)} 
                    className="p-3.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white rounded-full transition-all cursor-pointer"
                    title="تعديل خصائص المخطط البصري"
                  >
                    <ArrowLeft size={18} />
                  </button>
                </div>

              </div>

              {/* Dynamic container body switcher */}
              <div className="p-8 md:p-14">
                 
                 {/* Tab A: The Semiotic Visual Blueprint Report */}
                 {activeTab === 'report' && (
                   <div className="space-y-12">
                     
                     {/* Generator View Screen */}
                     {finalImage ? (
                      <div className="w-full flex flex-col items-center justify-center animate-in zoom-in-95 duration-500">
                        <div className="relative group rounded-[3rem] overflow-hidden border border-neutral-800 shadow-2xl max-w-full">
                           <img src={finalImage} alt="Echorouk Generated Visual Asset" className="max-h-[550px] w-auto object-contain mx-auto" />
                           <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                              <a 
                                href={finalImage} 
                                download="echorouk-nano-output.png" 
                                className="bg-white text-black font-extrabold px-6 py-3 rounded-full text-base hover:scale-105 transition-transform flex items-center gap-2"
                              >
                                <Download size={18} /> تحميل بجودة فائقة
                              </a>
                           </div>
                        </div>
                        <p className="text-neutral-500 text-sm font-semibold mt-4">انقر بالزر الأيمن أو اختر تحميل لحفظ العمل الفني</p>
                      </div>
                     ) : (
                      <div className="w-full h-80 border border-dashed border-neutral-900 rounded-[2.5rem] bg-black/40 flex flex-col items-center justify-center p-8 text-center gap-4">
                        <ImageIcon size={48} className="text-neutral-700 animate-pulse" />
                        <h4 className="text-xl font-bold text-neutral-500">مشهد فارغ للملف البصري</h4>
                        <p className="text-neutral-600 text-sm max-w-lg leading-relaxed">انقر على زر "توليد الصورة بذكاء" في الأعلى للاتصال بقناة محرك التوليد وتحويل الهندسة البصرية إلى رسم صحفي سيميائي فائق الحجم والملامس.</p>
                      </div>
                     )}

                     {/* Engineering Final Prompt Block */}
                     <section className="space-y-4 text-right" dir="rtl">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-mono text-neutral-600 tracking-wider">CHRONICLE STYLER v3.5</span>
                          <span className="text-lg font-black text-orange-500 flex items-center gap-2 pr-2 border-r-4 border-orange-500">الرمز المصدري التوليدي (AI Master Prompt)</span>
                        </div>
                        <div className="bg-black p-8 rounded-2xl border border-neutral-900 relative overflow-hidden group">
                           <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-orange-500 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-500" />
                           <p className="text-neutral-300 text-base font-mono leading-relaxed text-left" dir="ltr">{generatedData.finalPrompt}</p>
                        </div>
                     </section>

                     {/* The Bento-style Multi-Dimensional Breakdown */}
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-right" dir="rtl">
                        <ResultCard title="التشريح البصري والمشهد" content={generatedData.subjectDescription} />
                        <ResultCard title="مواصفات الاستوديو والعدسة" content={generatedData.cameraOptics} />
                        <ResultCard title="هندسة الإضاءة والظلال" content={generatedData.lightingDetails} />
                        <ResultCard title="توزيع الرمزية السيميائية" content={generatedData.emojiDetails} />
                        <ResultCard title="تحليل ملمس الخامات" content={generatedData.textureDetails} />
                        <ResultCard title="لوحة الألوان المعتمدة" content={generatedData.colorTheory} />
                        <ResultCard title="إستراتيجية توزيع التكوين" content={generatedData.compositionStrategy} contentClass="col-span-1 md:col-span-2" />
                        <ResultCard title="توافق دمج الشروق الفني" content={generatedData.artisticBlendingDetails} />
                     </div>

                   </div>
                 )}

                 {/* Tab B: Raw JSON Export View */}
                 {activeTab === 'json' && (
                   <div className="bg-black p-8 rounded-3xl border border-neutral-900 shadow-inner">
                     <pre className="text-green-500 font-mono text-sm overflow-x-auto selection:bg-green-500/20 leading-relaxed text-left" dir="ltr">
                        {JSON.stringify(generatedData, null, 2)}
                     </pre>
                   </div>
                 )}

                 {/* Tab C: Interactive Local Records History */}
                 {activeTab === 'history' && (
                   <div className="space-y-8 text-right" dir="rtl">
                     <div className="flex justify-between items-center border-b border-neutral-900 pb-4">
                       <h3 className="text-2xl font-black text-white">أحدث السجل والملفات السابقة</h3>
                       {history.length > 0 && (
                         <button 
                           onClick={() => saveHistory([])}
                           className="text-red-500 hover:text-red-400 font-bold text-sm transition-colors flex items-center gap-1 cursor-pointer"
                         >
                           <Trash2 size={14} /> مسح السجل بأكمله
                         </button>
                       )}
                     </div>

                     {history.length === 0 ? (
                       <div className="text-center py-16 text-neutral-600 text-lg font-bold flex flex-col items-center gap-2">
                         <Clock size={36} />
                         <span>السجل فارغ تماماً حالياً.</span>
                       </div>
                     ) : (
                       <div className="grid grid-cols-1 gap-6">
                         {history.map((item) => (
                           <div 
                             key={item.id} 
                             onClick={() => {
                               setGeneratedData(item.promptData);
                               setFinalImage(item.finalImage || null);
                               setActiveTab('report');
                             }}
                             className="p-6 bg-neutral-950 hover:bg-neutral-900/60 border border-neutral-900 hover:border-orange-500/30 rounded-2xl flex flex-col md:flex-row gap-6 items-center transition-all cursor-pointer group"
                           >
                              {item.finalImage ? (
                                <img src={item.finalImage} className="w-full md:w-44 h-28 object-cover rounded-xl shadow-md" alt="History preview" />
                              ) : (
                                <div className="w-full md:w-44 h-28 bg-black/50 rounded-xl flex items-center justify-center border border-neutral-900 text-neutral-700">
                                  <ImageIcon size={28} />
                                </div>
                              )}
                              
                              <div className="flex-1 text-right space-y-2 w-full">
                                <div className="flex justify-between items-center flex-row-reverse gap-4">
                                  <span className="text-neutral-600 text-xs font-semibold">{new Date(item.timestamp).toLocaleString('ar-EG')}</span>
                                  <h4 className="text-lg font-black text-white group-hover:text-orange-500 transition-colors">{item.analysis.headline}</h4>
                                </div>
                                <p className="text-neutral-500 text-sm line-clamp-2 leading-relaxed">{item.article}</p>
                              </div>

                              <button 
                                onClick={(e) => deleteHistoryItem(item.id, e)}
                                className="p-3 text-neutral-600 hover:text-red-500 rounded-full hover:bg-red-500/10 transition-colors w-fit mr-auto self-end md:self-center"
                                title="حذف السجل"
                              >
                                <Trash2 size={16} />
                              </button>
                           </div>
                         ))}
                       </div>
                     )}
                   </div>
                 )}

              </div>
            </div>
          </div>
        )}

      </main>

      {/* Structured Footer */}
      <footer className="w-full mt-24 py-10 border-t border-neutral-900 flex flex-col md:flex-row items-center justify-between text-neutral-600 font-semibold gap-4 text-xs">
        <p className="tracking-widest uppercase font-mono">© 2026 Echorouk Online Visual Technology Laboratory</p>
        <div className="flex items-center gap-2">
          <span>شفرة سيميائية متطورة على خوادمنا السحابية</span>
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        </div>
      </footer>

    </div>
  );
};

// Sub-components
const StepBadge = ({ active, number, label, icon }: { active: boolean, number: number, label: string, icon: React.ReactNode }) => (
  <div className="flex items-center gap-2 w-fit">
    <div className={cn(
      "w-12 h-12 rounded-xl flex items-center justify-center font-black transition-all relative",
      active ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/20 scale-105' : 'bg-neutral-900 text-neutral-600 scale-100 opacity-60'
    )}>
      {icon}
    </div>
    <span className={cn("hidden md:inline text-sm font-black tracking-wide", active ? 'text-white' : 'text-neutral-600')}>{label}</span>
  </div>
);

const Label = ({ text }: { text: string }) => (
  <label className="text-sm font-bold text-neutral-400 tracking-wide mb-3 block text-right border-r-2 border-orange-500/80 pr-2 select-none">{text}</label>
);

const ResultCard = ({ title, content, contentClass }: { title: string, content: string, contentClass?: string }) => (
  <div className={cn("bg-black/50 p-6 rounded-2xl border border-neutral-900 flex flex-col justify-between", contentClass)}>
    <h5 className="text-xs font-black text-neutral-500 uppercase tracking-widest mb-4 flex items-center justify-end gap-2">
      {title} <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(243,112,33,0.8)]" />
    </h5>
    <p className="text-neutral-300 text-sm leading-relaxed text-right font-medium tracking-tight flex-1">{content}</p>
  </div>
);

export default App;
