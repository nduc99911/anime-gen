import React, { useState, useRef, MouseEvent, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { GoogleGenAI } from "@google/genai";
import { 
  Sparkles, 
  User, 
  Palette, 
  Shirt, 
  Aperture, 
  Download, 
  RefreshCw, 
  Wand2,
  Dice5,
  Image as ImageIcon,
  Layers,
  Globe,
  Swords,
  Move3d,
  Rotate3d,
  MousePointer2
} from "lucide-react";

// --- Configuration Types & Constants ---

type ArtStyle = "2D Anime (Cel Shaded)" | "3D Anime (Rendered)" | "Watercolor" | "Retro 90s Anime";
type Theme = "Kawaii" | "Cool" | "Fantasy Armor" | "School Uniform" | "Cyberpunk Suit" | "Kimono" | "Casual Streetwear" | "Gothic Lolita" | "Maid/Butler";
type AspectRatio = "1:1" | "3:4" | "16:9";
type Language = "en" | "vi";

interface CharacterSettings {
  artStyle: ArtStyle;
  theme: Theme;
  hairstyle: string;
  hairColor: string;
  eyeShape: string;
  eyeColor: string;
  skinTone: string;
  faceShape: string;
  accessories: string;
  heldItem: string;
  pose: string;
  aspectRatio: AspectRatio;
  seed: number;
  is3DMode: boolean; // New mode for 360 rotation with fixed background
}

const DEFAULT_SETTINGS: CharacterSettings = {
  artStyle: "2D Anime (Cel Shaded)",
  theme: "Casual Streetwear",
  hairstyle: "Long flowing",
  hairColor: "Silver",
  eyeShape: "Large round",
  eyeColor: "Blue",
  skinTone: "Pale",
  faceShape: "Soft oval",
  accessories: "None",
  heldItem: "None",
  pose: "Standing confidently",
  aspectRatio: "3:4",
  seed: Math.floor(Math.random() * 1000000),
  is3DMode: false,
};

const OPTIONS = {
  hairstyles: ["Long flowing", "Short bob", "Twin-tails", "Ponytail", "Spiky", "Messy bun", "Braided", "Hime cut"],
  hairColors: ["Black", "Brown", "Blonde", "Silver", "Pink", "Blue", "Red", "Green", "Purple", "Multicolor"],
  eyeShapes: ["Large round", "Sharp/Tsurime", "Droopy/Tareme", "Narrow", "Cat-like"],
  eyeColors: ["Blue", "Green", "Red", "Gold", "Purple", "Heterochromia", "Black", "Brown"],
  skinTones: ["Pale", "Fair", "Tan", "Dark", "Olive", "Fantasy (Blue/Green)"],
  faceShapes: ["Soft oval", "Round", "Sharp", "Heart-shaped"],
  poses: ["Standing confidently", "Peace sign", "Sitting", "Action pose", "Looking back", "Crossed arms", "Floating"],
  accessories: ["None", "Glasses", "Cat ears", "Hat", "Headphones", "Choker", "Hair ribbon", "Mask", "Earrings", "Angel Wings", "Demon Wings", "Scarf", "Eyepatch", "Halo", "Horns"],
  heldItems: ["None", "Katana", "Magic Staff", "Gun", "Grimoire", "Folding Fan", "Umbrella", "Smartphone", "Guitar", "Plushie"],
};

// --- Translations ---

const TRANSLATIONS = {
  en: {
    title: "AniGen Studio",
    subtitle: "Premium Character Creator",
    section_style: "Style & Theme",
    label_art_style: "Art Style",
    label_theme: "Theme / Outfit",
    section_appearance: "Appearance",
    label_hairstyle: "Hairstyle",
    label_hair_color: "Hair Color",
    label_eye_color: "Eye Color",
    label_eye_shape: "Eye Shape",
    label_skin_tone: "Skin Tone",
    label_face_shape: "Face Shape",
    section_details: "Details & Pose",
    label_accessories: "Accessories",
    label_held_item: "Held Item",
    label_pose: "Pose",
    section_settings: "Settings",
    label_format: "Format",
    label_seed: "Consistency Seed",
    label_3d_mode: "3D Hologram Mode",
    desc_3d_mode: "Black BG + 360° Spin",
    btn_generate: "GENERATE CHARACTER",
    btn_generating: "Generating...",
    empty_title: "Ready to Create",
    empty_desc: "Customize your character on the left and hit generate to see the magic happen.",
    badge_quality: "High Quality",
    badge_ai: "Unique AI Art",
    error_title: "Generation Error",
    footer_seed: "Seed",
    footer_model: "Model",
    hint_interactive: "Drag to rotate 360°",
    hint_tilt: "Hover for 3D Tilt"
  },
  vi: {
    title: "AniGen Studio",
    subtitle: "Tạo Nhân Vật Cao Cấp",
    section_style: "Phong Cách & Chủ Đề",
    label_art_style: "Phong Cách Nghệ Thuật",
    label_theme: "Chủ Đề / Trang Phục",
    section_appearance: "Ngoại Hình",
    label_hairstyle: "Kiểu Tóc",
    label_hair_color: "Màu Tóc",
    label_eye_color: "Màu Mắt",
    label_eye_shape: "Dáng Mắt",
    label_skin_tone: "Màu Da",
    label_face_shape: "Khuôn Mặt",
    section_details: "Chi Tiết & Tư Thế",
    label_accessories: "Phụ Kiện",
    label_held_item: "Vật Cầm Tay",
    label_pose: "Tư Thế",
    section_settings: "Cài Đặt",
    label_format: "Định Dạng",
    label_seed: "Seed (Tính Nhất Quán)",
    label_3d_mode: "Chế độ 3D Hologram",
    desc_3d_mode: "Nền đen + Xoay 360°",
    btn_generate: "TẠO NHÂN VẬT",
    btn_generating: "Đang Tạo...",
    empty_title: "Sẵn Sàng Sáng Tạo",
    empty_desc: "Tùy chỉnh nhân vật ở cột bên trái và nhấn tạo để xem điều kỳ diệu.",
    badge_quality: "Chất Lượng Cao",
    badge_ai: "Nghệ Thuật AI",
    error_title: "Lỗi Tạo Ảnh",
    footer_seed: "Seed",
    footer_model: "Mô hình",
    hint_interactive: "Kéo để xoay 360°",
    hint_tilt: "Rê chuột để nghiêng 3D"
  }
};

const OPTION_TRANSLATIONS: Record<string, Record<string, string>> = {
  vi: {
    // Art Styles
    "2D Anime (Cel Shaded)": "Anime 2D (Cel Shaded)",
    "3D Anime (Rendered)": "Anime 3D (Rendered)",
    "Retro 90s Anime": "Anime Thập Niên 90",
    "Watercolor": "Màu Nước",
    // Themes
    "Kawaii": "Dễ Thương (Kawaii)",
    "Cool": "Ngầu",
    "Fantasy Armor": "Giáp Giả Tưởng",
    "School Uniform": "Đồng Phục Học Sinh",
    "Cyberpunk Suit": "Cyberpunk",
    "Kimono": "Kimono",
    "Casual Streetwear": "Đồ Dạo Phố",
    "Gothic Lolita": "Gothic Lolita",
    "Maid/Butler": "Hầu Gái/Quản Gia",
    // Hairstyles
    "Long flowing": "Dài bồng bềnh",
    "Short bob": "Tóc ngắn Bob",
    "Twin-tails": "Tóc hai bím",
    "Ponytail": "Tóc đuôi ngựa",
    "Spiky": "Tóc gai nhọn",
    "Messy bun": "Búi tóc rối",
    "Braided": "Tóc tết",
    "Hime cut": "Tóc Hime",
    // Colors
    "Black": "Đen",
    "Brown": "Nâu",
    "Blonde": "Vàng",
    "Silver": "Bạc",
    "Pink": "Hồng",
    "Blue": "Xanh Dương",
    "Red": "Đỏ",
    "Green": "Xanh Lá",
    "Purple": "Tím",
    "Multicolor": "Đa Sắc",
    "Gold": "Vàng Kim",
    "Heterochromia": "Hai Màu Mắt",
    // Eye Shapes
    "Large round": "Tròn to",
    "Sharp/Tsurime": "Sắc sảo (Tsurime)",
    "Droopy/Tareme": "Mắt cụp (Tareme)",
    "Narrow": "Hẹp",
    "Cat-like": "Mắt mèo",
    // Skin Tones
    "Pale": "Trắng nhợt",
    "Fair": "Trắng sáng",
    "Tan": "Rám nắng",
    "Dark": "Da ngăm",
    "Olive": "Da ô liu",
    "Fantasy (Blue/Green)": "Giả tưởng (Xanh)",
    // Face Shapes
    "Soft oval": "Trái xoan (Oval)",
    "Round": "Tròn",
    "Sharp": "Góc cạnh",
    "Heart-shaped": "Trái tim",
    // Poses
    "Standing confidently": "Đứng tự tin",
    "Peace sign": "Giơ tay chữ V",
    "Sitting": "Ngồi",
    "Action pose": "Tư thế hành động",
    "Looking back": "Ngoái nhìn lại",
    "Crossed arms": "Khoanh tay",
    "Floating": "Lơ lửng",
    // Accessories
    "None": "Không",
    "Glasses": "Kính",
    "Cat ears": "Tai mèo",
    "Hat": "Mũ",
    "Headphones": "Tai nghe",
    "Choker": "Vòng cổ",
    "Hair ribbon": "Nơ cài tóc",
    "Mask": "Khẩu trang/Mặt nạ",
    "Earrings": "Bông tai",
    "Angel Wings": "Cánh Thiên Thần",
    "Demon Wings": "Cánh Ác Quỷ",
    "Scarf": "Khăn Choàng",
    "Eyepatch": "Bịt Mắt",
    "Halo": "Vòng Hào Quang",
    "Horns": "Sừng",
    // Held Items
    "Katana": "Kiếm Nhật",
    "Magic Staff": "Gậy Phép",
    "Gun": "Súng",
    "Grimoire": "Sách Phép",
    "Folding Fan": "Quạt Xếp",
    "Umbrella": "Ô/Dù",
    "Smartphone": "Điện Thoại",
    "Guitar": "Đàn Guitar",
    "Plushie": "Gấu Bông"
  }
};

// --- Interactive 3D Viewer Component ---
// Handles both subtle card tilt (Standard) and 360 spin (Hologram/3D Mode)
const InteractiveViewer = ({ children, active, is3DMode }: React.PropsWithChildren<{ active: boolean, is3DMode: boolean }>) => {
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const startRef = useRef({ x: 0, y: 0 });
  const currentRotationRef = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  // Reset rotation when mode changes
  useEffect(() => {
    setRotation({ x: 0, y: 0 });
    currentRotationRef.current = { x: 0, y: 0 };
  }, [is3DMode]);

  const handleMouseDown = (e: MouseEvent<HTMLDivElement>) => {
    if (!active || !is3DMode) return;
    setIsDragging(true);
    startRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!active) return;

    if (is3DMode) {
      // 360 Spin Logic (Drag)
      if (!isDragging) return;
      
      const deltaX = e.clientX - startRef.current.x;
      // const deltaY = e.clientY - startRef.current.y;
      
      const newY = currentRotationRef.current.y + deltaX * 0.5;
      
      setRotation({ x: 0, y: newY });
    } else {
      // Tilt Logic (Hover)
      if (!containerRef.current) return;
      const box = containerRef.current.getBoundingClientRect();
      const x = e.clientX - box.left;
      const y = e.clientY - box.top;
      
      const centerX = box.width / 2;
      const centerY = box.height / 2;
      
      const maxDeg = 15;
      const rotateX = ((y - centerY) / centerY) * -maxDeg;
      const rotateY = ((x - centerX) / centerX) * maxDeg;
      
      setRotation({ x: rotateX, y: rotateY });
    }
  };

  const handleMouseUp = () => {
    if (is3DMode) {
      setIsDragging(false);
      currentRotationRef.current = { x: rotation.x, y: rotation.y };
    }
  };

  const handleMouseLeave = () => {
    if (is3DMode) {
      setIsDragging(false);
      currentRotationRef.current = { x: rotation.x, y: rotation.y };
    } else {
      setRotation({ x: 0, y: 0 });
    }
  };

  const transformStyle = is3DMode 
    ? `perspective(1000px) rotateY(${rotation.y}deg)`
    : `perspective(1000px) rotateX(${rotation.x.toFixed(2)}deg) rotateY(${rotation.y.toFixed(2)}deg) scale3d(1.02, 1.02, 1.02)`;

  return (
    <div 
      ref={containerRef}
      className={`relative flex items-center justify-center w-full h-full p-8 ${is3DMode ? 'cursor-ew-resize' : ''}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
    >
      <div 
        className="relative transition-transform duration-75 ease-out will-change-transform z-20"
        style={{ transform: transformStyle, transformStyle: 'preserve-3d' }}
      >
        {children}
        
        {/* Shine effect for Tilt Mode */}
        {active && !is3DMode && (
           <div className="absolute inset-0 rounded-xl bg-gradient-to-tr from-white/10 to-transparent opacity-0 hover:opacity-100 pointer-events-none transition-opacity duration-300 mix-blend-overlay" />
        )}
      </div>
    </div>
  );
};


// --- Main Application Component ---

const App = () => {
  const [settings, setSettings] = useState<CharacterSettings>(DEFAULT_SETTINGS);
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [promptDisplay, setPromptDisplay] = useState<string>("");
  const [lang, setLang] = useState<Language>("vi"); 

  const t = (key: keyof typeof TRANSLATIONS['en']) => TRANSLATIONS[lang][key];
  
  const tOpt = (val: string) => {
    if (lang === 'en') return val;
    return OPTION_TRANSLATIONS['vi'][val] || val;
  };

  const updateSetting = (key: keyof CharacterSettings, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const randomizeSeed = () => {
    updateSetting("seed", Math.floor(Math.random() * 1000000));
  };

  const toggleLang = () => {
    setLang(prev => prev === 'en' ? 'vi' : 'en');
  };

  const generateCharacter = async () => {
    setLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        throw new Error("API Key is missing. Please set it in the environment.");
      }

      const ai = new GoogleGenAI({ apiKey });

      const styleKeywords = settings.artStyle === "2D Anime (Cel Shaded)" 
        ? "high quality 2D anime art, cel shaded, clean lineart, flat vibrant colors, ufotable style, kyoto animation style"
        : settings.artStyle === "3D Anime (Rendered)"
        ? "3D anime style render, unreal engine 5, octane render, raytracing, soft realistic shading, depth of field"
        : settings.artStyle === "Retro 90s Anime"
        ? "retro 90s anime aesthetic, vhs glitch effect, hand drawn, sailor moon style"
        : "watercolor anime style, soft edges, artistic, dreamy";

      const backgroundPrompt = settings.is3DMode 
        ? "solid black background, high contrast, rim lighting, no background details, character cutout style" 
        : "simple clean background, atmospheric lighting matching the theme";

      const prompt = `
        Create a masterpiece anime character illustration.
        Subject: A single character with consistent features.
        Theme: ${settings.theme}.
        Appearance:
        - Hair: ${settings.hairColor} color, ${settings.hairstyle} style.
        - Eyes: ${settings.eyeColor} color, ${settings.eyeShape} shape, highly detailed beautiful eyes.
        - Face: ${settings.faceShape} shape, ${settings.skinTone} skin tone.
        - Outfit: Detailed ${settings.theme} outfit, high fashion or thematic armor/suit.
        - Accessories: ${settings.accessories}.
        - Holding Item: ${settings.heldItem}.
        Pose: ${settings.pose}.
        
        Art Style: ${styleKeywords}.
        Background: ${backgroundPrompt}.
        Quality: 8k resolution, ultra-detailed, masterpiece, trending on artstation, best quality.
      `.trim();

      setPromptDisplay(prompt);

      const response = await ai.models.generateContent({
        model: "gemini-3-pro-image-preview",
        contents: {
            parts: [{ text: prompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: settings.aspectRatio,
            imageSize: "1K"
          },
          seed: settings.seed
        },
      });

      let foundImage = false;
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            const base64String = part.inlineData.data;
            setGeneratedImage(`data:image/png;base64,${base64String}`);
            foundImage = true;
            break;
          }
        }
      }

      if (!foundImage) {
        throw new Error("No image generated. The model might have refused the request.");
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to generate character.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (generatedImage) {
      const link = document.createElement("a");
      link.href = generatedImage;
      link.download = `anime-character-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col md:flex-row font-sans selection:bg-pink-500 selection:text-white">
      
      {/* --- Sidebar Controls --- */}
      <div className="w-full md:w-[450px] flex-shrink-0 flex flex-col h-screen border-r border-slate-800 bg-slate-900 overflow-hidden">
        
        <div className="p-6 border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm z-10 flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <div className="bg-gradient-to-br from-pink-500 to-purple-600 p-2 rounded-lg">
                <Sparkles size={20} className="text-white" />
              </div>
              <h1 className="text-2xl font-bold font-heading bg-clip-text text-transparent bg-gradient-to-r from-pink-400 to-purple-400">
                {t('title')}
              </h1>
            </div>
            <p className="text-xs text-slate-500 font-medium tracking-wider uppercase ml-1">{t('subtitle')}</p>
          </div>
          
          <button 
            onClick={toggleLang}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors text-xs font-bold text-slate-300"
          >
            <Globe size={14} />
            {lang === 'en' ? 'EN' : 'VI'}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth">
          
          {/* Section: Art & Theme */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-pink-400 mb-2">
              <Palette size={18} />
              <h3 className="font-bold text-sm tracking-wide uppercase">{t('section_style')}</h3>
            </div>
            
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_art_style')}</label>
                <select 
                  value={settings.artStyle}
                  onChange={(e) => updateSetting("artStyle", e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2.5 text-sm focus:ring-2 focus:ring-pink-500 outline-none transition-all"
                >
                  <option value="2D Anime (Cel Shaded)">{tOpt("2D Anime (Cel Shaded)")}</option>
                  <option value="3D Anime (Rendered)">{tOpt("3D Anime (Rendered)")}</option>
                  <option value="Retro 90s Anime">{tOpt("Retro 90s Anime")}</option>
                  <option value="Watercolor">{tOpt("Watercolor")}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_theme')}</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["Kawaii", "Cool", "Fantasy Armor", "School Uniform", "Cyberpunk Suit", "Kimono", "Casual Streetwear", "Gothic Lolita"] as Theme[]).map((thm) => (
                     <button
                       key={thm}
                       onClick={() => updateSetting("theme", thm)}
                       className={`text-xs py-2 px-3 rounded-md border transition-all truncate ${
                         settings.theme === thm 
                           ? "bg-purple-600/20 border-purple-500 text-purple-200" 
                           : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600"
                       }`}
                     >
                       {tOpt(thm)}
                     </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Section: Physical Appearance */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-blue-400 mb-2">
              <User size={18} />
              <h3 className="font-bold text-sm tracking-wide uppercase">{t('section_appearance')}</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Hair */}
              <div className="col-span-2">
                 <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_hairstyle')}</label>
                 <select 
                    value={settings.hairstyle}
                    onChange={(e) => updateSetting("hairstyle", e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    {OPTIONS.hairstyles.map(h => <option key={h} value={h}>{tOpt(h)}</option>)}
                  </select>
              </div>

              {/* Hair Color */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_hair_color')}</label>
                <div className="flex flex-wrap gap-2">
                  {OPTIONS.hairColors.map(c => (
                    <button
                      key={c}
                      onClick={() => updateSetting("hairColor", c)}
                      className={`w-6 h-6 rounded-full border-2 ${
                        settings.hairColor === c ? "border-white shadow-[0_0_10px_rgba(255,255,255,0.5)] scale-110" : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c.toLowerCase() === 'multicolor' ? 'transparent' : c, backgroundImage: c.toLowerCase() === 'multicolor' ? 'linear-gradient(to right, red, orange, yellow, green, blue, indigo, violet)' : 'none' }}
                      title={tOpt(c)}
                    />
                  ))}
                </div>
              </div>

              {/* Eye Color */}
               <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_eye_color')}</label>
                <div className="flex flex-wrap gap-2">
                  {OPTIONS.eyeColors.map(c => (
                    <button
                      key={c}
                      onClick={() => updateSetting("eyeColor", c)}
                      className={`w-6 h-6 rounded-full border-2 ${
                        settings.eyeColor === c ? "border-white shadow-[0_0_10px_rgba(255,255,255,0.5)] scale-110" : "border-transparent opacity-60 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c.toLowerCase() === 'heterochromia' ? 'transparent' : c, backgroundImage: c.toLowerCase() === 'heterochromia' ? 'linear-gradient(to right, blue, gold)' : 'none' }}
                      title={tOpt(c)}
                    />
                  ))}
                </div>
              </div>

              {/* Eye Shape */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_eye_shape')}</label>
                <select 
                  value={settings.eyeShape}
                  onChange={(e) => updateSetting("eyeShape", e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {OPTIONS.eyeShapes.map(o => <option key={o} value={o}>{tOpt(o)}</option>)}
                </select>
              </div>

              {/* Skin Tone */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_skin_tone')}</label>
                <select 
                  value={settings.skinTone}
                  onChange={(e) => updateSetting("skinTone", e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {OPTIONS.skinTones.map(o => <option key={o} value={o}>{tOpt(o)}</option>)}
                </select>
              </div>

              {/* Face Shape */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_face_shape')}</label>
                <select 
                  value={settings.faceShape}
                  onChange={(e) => updateSetting("faceShape", e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  {OPTIONS.faceShapes.map(o => <option key={o} value={o}>{tOpt(o)}</option>)}
                </select>
              </div>
            </div>
          </section>

          {/* Section: Details & Pose */}
          <section className="space-y-4">
             <div className="flex items-center gap-2 text-green-400 mb-2">
              <Shirt size={18} />
              <h3 className="font-bold text-sm tracking-wide uppercase">{t('section_details')}</h3>
            </div>

            <div className="grid grid-cols-1 gap-4">
               {/* Accessories */}
               <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_accessories')}</label>
                <div className="flex flex-wrap gap-2">
                  {OPTIONS.accessories.map((acc) => (
                    <button
                       key={acc}
                       onClick={() => updateSetting("accessories", acc)}
                       className={`text-xs py-1.5 px-3 rounded-full border transition-all ${
                         settings.accessories === acc 
                           ? "bg-green-600/20 border-green-500 text-green-200" 
                           : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600"
                       }`}
                     >
                       {tOpt(acc)}
                     </button>
                  ))}
                </div>
              </div>
              
              {/* Held Items */}
              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1.5">
                  <Swords size={12} />
                  {t('label_held_item')}
                </label>
                 <select 
                  value={settings.heldItem}
                  onChange={(e) => updateSetting("heldItem", e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                >
                  {OPTIONS.heldItems.map(o => <option key={o} value={o}>{tOpt(o)}</option>)}
                </select>
              </div>

              {/* Pose */}
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_pose')}</label>
                 <select 
                  value={settings.pose}
                  onChange={(e) => updateSetting("pose", e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                >
                  {OPTIONS.poses.map(o => <option key={o} value={o}>{tOpt(o)}</option>)}
                </select>
              </div>
            </div>
          </section>

          {/* Section: Technical */}
           <section className="space-y-4">
             <div className="flex items-center gap-2 text-yellow-400 mb-2">
              <Aperture size={18} />
              <h3 className="font-bold text-sm tracking-wide uppercase">{t('section_settings')}</h3>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
               <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_format')}</label>
                 <div className="flex rounded-md bg-slate-800 border border-slate-700 p-1">
                   {(["1:1", "3:4", "16:9"] as AspectRatio[]).map(r => (
                     <button
                      key={r}
                      onClick={() => updateSetting("aspectRatio", r)}
                      className={`flex-1 text-xs py-1 rounded transition-all ${settings.aspectRatio === r ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'}`}
                     >
                       {r}
                     </button>
                   ))}
                 </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">{t('label_seed')}</label>
                <div className="flex gap-2">
                  <input 
                    type="number"
                    value={settings.seed}
                    onChange={(e) => updateSetting("seed", parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-yellow-500 outline-none"
                  />
                  <button onClick={randomizeSeed} className="p-2 bg-slate-800 border border-slate-700 rounded-lg hover:bg-slate-700 text-yellow-400" title="Randomize Seed">
                    <Dice5 size={18} />
                  </button>
                </div>
              </div>

               {/* 3D Mode Toggle */}
               <div className="col-span-2 bg-slate-800/50 rounded-lg p-3 border border-slate-700 flex items-center justify-between">
                <div>
                   <div className="flex items-center gap-2 text-sm font-bold text-white">
                      <Rotate3d size={16} className="text-pink-400"/>
                      {t('label_3d_mode')}
                   </div>
                   <div className="text-xs text-slate-400">{t('desc_3d_mode')}</div>
                </div>
                
                <button 
                  onClick={() => updateSetting("is3DMode", !settings.is3DMode)}
                  className={`w-12 h-6 rounded-full transition-colors relative ${settings.is3DMode ? 'bg-pink-500' : 'bg-slate-600'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${settings.is3DMode ? 'left-7' : 'left-1'}`} />
                </button>
              </div>
            </div>
           </section>

           <div className="h-10"></div> {/* Spacer */}

        </div>

        {/* Generate Action */}
        <div className="p-6 border-t border-slate-800 bg-slate-900 z-10">
          <button
            onClick={generateCharacter}
            disabled={loading}
            className={`w-full py-4 rounded-xl font-bold text-lg tracking-wide shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2 ${
              loading 
                ? "bg-slate-700 text-slate-400 cursor-not-allowed" 
                : "bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white shadow-purple-900/50"
            }`}
          >
            {loading ? (
              <>
                <RefreshCw className="animate-spin" size={20} /> {t('btn_generating')}
              </>
            ) : (
              <>
                <Wand2 size={20} /> {t('btn_generate')}
              </>
            )}
          </button>
        </div>
      </div>

      {/* --- Main Preview Area --- */}
      <div className="flex-1 bg-slate-950 relative flex flex-col items-center justify-center p-4 md:p-8 overflow-hidden">
        
        {/* Background Pattern */}
        <div className="absolute inset-0 z-0 opacity-10 pointer-events-none" style={{ 
          backgroundImage: "radial-gradient(#475569 1px, transparent 1px)", 
          backgroundSize: "20px 20px" 
        }}></div>

        {/* Image Container */}
        <div className="relative z-10 w-full h-full max-w-4xl flex flex-col items-center justify-center">
          
          {generatedImage ? (
            <InteractiveViewer active={true} is3DMode={settings.is3DMode}>
              <div className={`relative group ${settings.is3DMode ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}`}>
                {/* Glow effect only in standard mode */}
                {!settings.is3DMode && (
                  <div className="absolute -inset-1 bg-gradient-to-r from-pink-600 to-purple-600 rounded-2xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
                )}
                
                <img 
                  src={generatedImage} 
                  alt="Generated Anime Character" 
                  className={`relative rounded-xl shadow-2xl max-h-[80vh] w-auto object-contain 
                    ${settings.is3DMode 
                      ? 'mix-blend-screen brightness-110 contrast-125 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]' 
                      : 'bg-slate-900 border border-slate-800'
                    }
                  `}
                />
                
                {/* Overlay Actions (Download) */}
                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                  <button 
                    onClick={handleDownload}
                    className="bg-slate-900/80 hover:bg-slate-800 text-white p-3 rounded-lg backdrop-blur-md border border-slate-700 shadow-lg transition-transform hover:scale-105"
                    title="Download Image"
                  >
                    <Download size={20} />
                  </button>
                </div>

                {/* Interaction Hint */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/50 backdrop-blur-md px-3 py-1 rounded-full border border-white/10 text-white/80 text-[10px] uppercase tracking-widest font-bold flex items-center gap-2 pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity whitespace-nowrap z-30">
                  {settings.is3DMode ? (
                    <><Rotate3d size={12} /> {t('hint_interactive')}</>
                  ) : (
                    <><Move3d size={12} /> {t('hint_tilt')}</>
                  )}
                </div>
              </div>
            </InteractiveViewer>
          ) : (
            <div className="text-center p-12 border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/30 max-w-lg w-full">
              <div className="bg-slate-800/50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                <ImageIcon size={40} className="text-slate-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-300 mb-2">{t('empty_title')}</h2>
              <p className="text-slate-500 mb-6">{t('empty_desc')}</p>
              <div className="flex justify-center gap-4 text-xs text-slate-600 uppercase tracking-widest font-semibold">
                <span className="flex items-center gap-1"><Layers size={14}/> {t('badge_quality')}</span>
                <span className="flex items-center gap-1"><Sparkles size={14}/> {t('badge_ai')}</span>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-6 bg-red-500/10 border border-red-500/50 text-red-200 px-6 py-4 rounded-lg max-w-lg text-center backdrop-blur-sm">
              <p className="font-semibold">{t('error_title')}</p>
              <p className="text-sm opacity-80">{error}</p>
            </div>
          )}
          
        </div>
        
        {/* Footer / Credits */}
        <div className="absolute bottom-4 right-6 text-slate-600 text-xs font-mono hidden md:block">
           {t('footer_seed')}: {settings.seed} • {t('footer_model')}: Gemini 3 Pro
        </div>

      </div>

    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);