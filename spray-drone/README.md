# درون الرشّ: حقول الفرات | Spray Drone: Euphrates Fields

لعبة درون زراعي 3D (Three.js/WebGL) من **MURTAZA GAME STUDIO** — المطور مرتضى / Developer Mortada.

حلّق بدرون رشّ زراعي فوق 48 خلية محصول على ضفة نهر الفرات وقت العصر الذهبي — نخيل وقناة ماء وقرية بقباب وأبراج كهرباء. رشّ الخلايا الجافة حتى تخضرّ (الهدف 44 من 48 قبل انتهاء 4 دقائق)، وعبّئ الخزان بالتحليق المنخفض فوق قناة الماء، واشحن البطارية عند منصة الشحن قرب القرية. احذر أسلاك الكهرباء في الارتفاع المتوسط، والطيور الطائرة، وهبّات الرياح التي تدفع الدرون والرذاذ معاً!

A 3D agricultural spray-drone game: turn 44 of 48 dry crop cells green along the Euphrates before time runs out. Refill your tank low over the water canal, recharge at the village pad, dodge power lines and birds, and mind the wind drifting your mist. Combo scoring up to ×5, live minimap, 3 cameras.

## التحكم | Controls
- **لمس:** عصا تحكم تناظرية + زر رشّ 112px + ▲▼ للارتفاع، اهتزاز عند الرشّ الناجح/التصادم/التعبئة
- **كيبورد:** WASD/الأسهم للطيران، R/F (أو Shift/Ctrl) للارتفاع، مسافة للرشّ، P إيقاف، C كاميرا (مطاردة/علوية/جانبية)، M صوت، L لغة
- ثنائي اللغة عربي RTL/EN، صوت WebAudio بطبقات (مراوح/رياح/رذاذ/نجاح يصعد مع الكومبو/تحذير/تصادم)، أفضل نتيجة محفوظة

## التشغيل | Run
افتح `index.html` في المتصفح (يحتاج إنترنت لتحميل Three.js من CDN).

## الاختبار | Tests
- `node test-logic.js` — محاكاة منطق: بوت يفوز 7 بذور، خامل يخسر، رشّ/تعبئة/شحن/تصادم طير وسلك/كومبو/رياح/حدود/إيقاف
- `node test-browser.js` — متصفح حقيقي headless بمقاس آيفون 390×844: بدء باللمس، جويستك، كيبورد، رشّ، إيقاف، لغة، كاميرا، صوت، نهاية وإعادة، كونسول نظيف + لقطات وغلاف

DEVELOPED BY MURTAZA / MURTAZA GAME STUDIO
Instagram @hd34 · +17633422732 · +447576061496
