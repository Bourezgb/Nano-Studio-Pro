import express from 'express';
import { GoogleGenAI, Type } from "@google/genai";
import { Vibe, AspectRatio, ImageType, TextPlacement, LogoPlaceholder } from "./types.js";
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Initialize Express
const app = express();
app.use(express.json({ limit: '50mb' }));

// Server-side Gemini initialization
// Set User-Agent as required by Gemini API Skill guidelines
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Endpoint 1: Semiotic News Analysis
app.post('/api/analyze', async (req, res) => {
  const { articleText } = req.body;
  if (!articleText || typeof articleText !== 'string') {
    return res.status(400).json({ error: "المقال الصحفي مطلوب." });
  }

  const systemInstruction = `
    أنت كبير المستشارين البصريين في "مؤسسة الشروق أونلاين". 
    مهمتك تشريح المقال لاستخلاص أعمق التفاصيل البصرية التي يمكن تحويلها لصور صحفية احترافية ذات سيميائية عميقة ومؤثرة.
    
    القواعد الجوهرية للتحليل:
    1. headline: الجوهر الدرامي للأخبار والخبر (عربي فصيح، بليغ ومختصر جداً).
    2. extraDetails: تفاصيل مجهرية غنية لسيناريو أو عناصر بصرية للبيئة والخلفية تصف المشهد المتوقع وتناسب الواقعية الصحفية (عربي فصيح بليغ).
    3. vibe: الحالة النفسية العميقة للخبر.
    4. imageType: التوجه والنمط الفني الأكثر ملاءمة وسلطة ومصداقية للقصة.
    5. suggestedHooks: قائمة من 3 إلى 5 كلمات هوك بليغة وقوية ومؤثرة جداً لجذب انتباه القارئ، يجب أن تكون كُل كلمة منها عبارة عن "كلمة واحدة فقط وبليغة".
    6. recommendedHookWord: الكلمة الأكثر قوة وتأثيراً وعمقاً على الإطلاق من بين الاقتراحات السابقة.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: `النص المنشور المراد تشريحه سيميائياً:\n"${articleText}"`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            extraDetails: { type: Type.STRING },
            vibe: { type: Type.STRING, enum: Object.values(Vibe) },
            imageType: { type: Type.STRING, enum: Object.values(ImageType) },
            suggestedHooks: { 
              type: Type.ARRAY, 
              items: { type: Type.STRING },
              description: "3 to 5 single-word powerful Arabic hook words"
            },
            recommendedHookWord: { type: Type.STRING }
          },
          required: ["headline", "extraDetails", "vibe", "imageType", "suggestedHooks", "recommendedHookWord"]
        }
      }
    });

    const parsedResult = JSON.parse(response.text || '{}');
    return res.json(parsedResult);
  } catch (error: any) {
    console.error("Analysis Endpoint Error:", error);
    return res.status(500).json({ error: "فشل التحليل البصري بسبب خطأ داخلي في معالجة الذكاء الاصطناعي." });
  }
});

// Endpoint 2: Elite Visual Prompt Engineering
app.post('/api/generate-prompt', async (req, res) => {
  const {
    headline,
    vibe,
    aspectRatio,
    textPlacement,
    logoPlaceholder,
    imageType,
    extraDetails,
    hookWord,
    base64Image,
    userAdditions
  } = req.body;

  const systemInstruction = `
    أنت كبير مهندسي الإنتاج البصري في "مختبرات الشروق نانو". مهمتك تفكيك وبناء "مخطط هندسي بصري مذهل ونخبوي" يركز بدقة بالغة على دمج الواقع بالمتخيل لإنتاج صورة صحفية استثنائية.
    
    يجب عليك ملء تفاصيل المخطط الهندسي البصري (كائن JSON) باللغة العربية البليغة والممتعة لجميع الخصائص، باستثناء القيمة "finalPrompt" التي يجب أن تصاغ بلغة إنجليزية سينمائية ساحرة ودقيقة وموجهة مباشرة لمحرك التوليد.

    قواعد صياغة كود محرك التوليد النهائي (finalPrompt) بالإنجليزية:
    - يجب أن تبدأ بالنمط الفني ${imageType} وتدمجه بالجوهر العاطفي للمزاج البصري ${vibe}.
    - صِف العناصر والمشهد بدقة فوتوغرافية غنية (highly detailed, realistic lighting, realistic shadows, photorealistic, cinematic shot).
    - حماية تموضع الشعار: صمم الزاوية ${logoPlaceholder} لتكون مساحة سلبية معتمة وخلفية داكنة خالية تماماً من العناصر لجعلها مناسبة لشعار الصحيفة.
    - تموضع كلمة الهوك: صمم الصورة بحيث تكون منطقة ${textPlacement} مهيأة ومثالية لإضافة كلمة بصرية عملاقة، وحافظ على بقية الصورة خالية من الكتابات والنصوص العشوائية المشوهة.
    - إذا توفرت تفاصيل وإضافات من المستخدم (${userAdditions || 'لا توجد'})، فاجعلها النواة المركزية والمحور البصري الطاغي في تكوين الصورة الفائقة.
    - النسبة البصرية والأبعاد المقترحة هي ${aspectRatio}. اذكر بوضوح aspect ratio ${aspectRatio} في صياغة البرومبت النهائي.
  `;

  const promptText = `المواصفات المطلوبة لبناء المخطط البصري:
    - الفكرة والحدث المركزي: ${headline}
    - المزاج النفسي والنمط البصري العام: ${vibe} (${imageType})
    - البيئة والخلفية المستخلصة: ${extraDetails}
    - النسبة والأبعاد: ${aspectRatio}
    - كلمة الإثارة البصرية المقترحة (المنطوق): ${hookWord || 'بدون نص'}
    - موضع النص البصري: ${textPlacement}
    - حجز مساحة الشعار: ${logoPlaceholder}
    - عناصر مخصصة من المصمم الصحفي: ${userAdditions || 'لا توجد'}`;

  const parts: any[] = [{ text: promptText }];

  if (base64Image) {
    parts.push({
      inlineData: {
        mimeType: "image/jpeg",
        data: base64Image.split(',')[1]
      }
    });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts },
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subjectDescription: { type: Type.STRING, description: "وصف سردي واقعي وعميق للعنصر المركزي في المشهد" },
            cameraOptics: { type: Type.STRING, description: "مواصفات ونوع الكاميرا الصحفية، العدسة المستخدمة، وزاوية التصوير السينمائي" },
            lightingDetails: { type: Type.STRING, description: "خطة هندسة الإضاءة والظلال السينمائية واتجاه وسكينة الضوء" },
            emojiDetails: { type: Type.STRING, description: "الأبعاد السيميائية المتقاطعة والرموز ثلاثية الأبعاد المقترحة لتطعيم الرمزية البصرية" },
            textureDetails: { type: Type.STRING, description: "تحليل الخامات البصرية والمواد والأسطح ودقة ملامس الجلد أو الأجسام" },
            colorTheory: { type: Type.STRING, description: "فلسفة الألوان، الألوان الطاغية، والتباين العاطفي الداعم للمزاج الصحفي كلوحة ألوان" },
            compositionStrategy: { type: Type.STRING, description: "إستراتيجية وتكوين الصورة البصرية وقاعدة الأثلاث أو التناظر المركزي" },
            artisticBlendingDetails: { type: Type.STRING, description: "التناغم بين العناصر الواقعية والأبعاد والرموز لدمج فني نخبوي رصين" },
            finalPrompt: { type: Type.STRING, description: "The final cinematic English image generation prompt optimized for Gemini Image Generator" },
            dimensions: { type: Type.STRING, description: "القياسات البكسلية المقترحة لملائمة الأبعاد" }
          },
          required: [
            "subjectDescription", "cameraOptics", "lightingDetails", "emojiDetails", 
            "textureDetails", "colorTheory", "compositionStrategy", "artisticBlendingDetails", 
            "finalPrompt", "dimensions"
          ]
        }
      }
    });

    const parsedData = JSON.parse(response.text || '{}');
    return res.json(parsedData);
  } catch (error: any) {
    console.error("Prompt Generation Endpoint Error:", error);
    return res.status(500).json({ error: "فشل إنتاج المخطط البصري بسبب خطأ داخلي في الذكاء الاصطناعي." });
  }
});

// Endpoint 3: Nano Banana Image Generation
app.post('/api/generate-image', async (req, res) => {
  const { prompt, aspectRatio } = req.body;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: "البرومبت النهائي مطلوب لتوليد الصورة." });
  }

  // Handle aspect ratios of gemini-2.5-flash-image
  // Natively supports "1:1", "3:4", "4:3", "9:16", and "16:9"
  let apiAspectRatio = "16:9";
  if (aspectRatio === "1:1") apiAspectRatio = "1:1";
  else if (aspectRatio === "9:16") apiAspectRatio = "9:16";
  else if (aspectRatio === "4:5") apiAspectRatio = "3:4"; // map to closest
  else if (aspectRatio === "21:9") apiAspectRatio = "16:9"; // map to closest

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: apiAspectRatio as any
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return res.json({ imageUrl: `data:image/png;base64,${part.inlineData.data}` });
      }
    }
    
    return res.status(500).json({ error: "فشل العثور على بيانات الصورة في الاستجابة المستلمة." });
  } catch (error: any) {
    console.error("Image Generation Endpoint Error:", error);
    return res.status(500).json({ error: "حدث خطأ أثناء الاتصال بمحرك توليد الصور." });
  }
});

// Serve Frontend using Vite Dev Server in development or Static Assets in production
const PORT = 3000;

async function start() {
  if (process.env.NODE_ENV === 'production') {
    // Serve production static assets from dist
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // Dynamically load Vite dev server middleware
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Echorouk Nano Studio Pro running on strictly on port http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start fullstack server:", err);
});
