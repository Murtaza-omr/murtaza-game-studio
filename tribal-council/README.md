# مجلس القبائل: صراع الواحات | Tribal Council: Oasis Dominion

لعبة استراتيجية حرب قبائل عربية بالأدوار (turn-based) على خريطة صحراء ثلاثية الأبعاد بـThree.js.
Turn-based Arab tribal strategy on a 3D desert board built with Three.js.

**▶ العب الآن / Play:** https://murtaza-omr.github.io/murtaza-game-studio/tribal-council/

## كيف تلعب؟ | How to play
- 🌴 **الهدف:** سيطر على الواحات الخمس كلها، أو اقضِ على قبيلتي «الرمال الحمراء» و«الغسق البنفسجية»، قبل نهاية 40 دوراً. عند انتهاء الأدوار تفوز إن ملكت 3 واحات فأكثر.
- 👆 **الهجوم:** انقر بلاطتك الفيروزية ثم بلاطة مجاورة (أعلى/أسفل/يمين/يسار) — نصف فرسانها يهاجمون، وتحتاج 3 فرسان على الأقل. المعركة: المهاجم يخسر قوات بقدر دفاع المدافع × عامل عشوائي 0.8–1.2؛ إن نجا مهاجمون احتلوا البلاطة.
- 🪙 **الدخل والتجنيد:** كل دور تكسب ذهباً = واحات×8 + بلاطات×2. التجنيد +5 فرسان بكلفة 20 ذهباً على بلاطة محددة.
- ⏭️ **إنهاء الدور:** بعدك تتحرك القبيلتان المنافستان بذكاء اصطناعي (دخل، تجنيد على الحدود، حتى 3 هجمات جشعة تفضّل الواحات) مع أنيميشن متتابع.
- ⌨️ **كيبورد:** الأسهم تحرك مؤشر الاختيار، Enter اختيار/هجوم، R تجنيد، E إنهاء دور، C كاميرا (3 زوايا)، P إيقاف مؤقت.
- 📱 لمس آيفون كامل، صوت مولّد بـWebAudio (طبول، صليل سيوف، عملات، رياح صحراء)، ثنائي اللغة عربي RTL/إنجليزي، وأفضل نتيجة محفوظة على جهازك.

- 🌴 **Goal:** Seize all five oases, or eliminate the Red Sands and Purple Dusk tribes, within 40 turns (own 3+ oases when turns run out to win).
- 👆 **Attack:** Tap your turquoise tile, then an adjacent tile — half its riders raid (needs 3+ riders). Battle losses scale with the defender × a seeded 0.8–1.2 factor; survivors occupy the tile.
- 🪙 **Income & recruiting:** Gold per turn = oases×8 + tiles×2. Recruit +5 riders for 20 gold.
- ⏭️ **End turn:** Both rival tribes then act with AI (income, border recruiting, up to 3 greedy raids preferring oases), animated step by step.
- ⌨️ **Keyboard:** Arrows + Enter, R recruit, E end turn, C camera (3 angles), P pause.
- 📱 Full iPhone touch, generated WebAudio sound (drums, sword clashes, coins, desert wind), Arabic RTL/English, best score saved locally.

## النقاط | Scoring
بلاطات×100 + واحات×250 + فرسان×5 + ذهب÷2 − أدوار×10، ومكافأة فوز +1000.
Tiles×100 + oases×250 + riders×5 + gold÷2 − turns×10, plus a +1000 win bonus.

## تقنياً | Tech
ملف واحد `index.html` (Three.js r128 من CDN، لا ملفات خارجية أخرى). منطق اللعبة نقي وبذري العشوائية وقابل للاختبار (`test-logic.js` بـNode، و`test-browser.js` بمتصفح Chromium حقيقي بمقاس هاتف).
Single-file `index.html` (Three.js r128 via CDN, no other external files). Pure seeded game logic, tested with Node (`test-logic.js`) and a real headless Chromium at phone size (`test-browser.js`).

---
**DEVELOPED BY MURTAZA · MURTAZA GAME STUDIO**
المطور مرتضى / Developer Mortada
@hd34 · +17633422732 · +447576061496
