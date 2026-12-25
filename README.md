# Tcore

Tcore — ChatGPT, Gemini va Claude’ga bitta chat oynasidan murojaat qilish uchun web-ilova. “Tcore” rejimi bir xil savolni uchta xizmatga bir vaqtda yuboradi va javoblarini alohida ko‘rsatadi; bu modellarning o‘zini bitta modelga birlashtirmaydi.

**Render’da joylashtirish:** [Tcore’ni Render’da ishga tushirish](https://render.com/deploy?repo=https://github.com/minecraftuz961-hub/Tcore) tugmasini ochib, GitHub/Render’da tasdiqlang. Deploy paytida yangi `GEMINI_API_KEY` kiriting.

## Ishga tushirish

1. Node.js 20.18 yoki yangirog‘ini o‘rnating.
2. `.env.example` faylidan `.env` nusxa yarating.
3. Foydalanmoqchi bo‘lgan AI xizmatlaringizning API kalitlarini `.env` ichiga kiriting. API kalitlar har bir provayderdan alohida olinadi va ulardan foydalanish pullik bo‘lishi mumkin.
4. `npm start` buyrug‘ini ishga tushiring.
5. Brauzerda `http://localhost:3000` manzilini oching.

Har bir kalit ixtiyoriy: sozlanmagan provayder uchun uning javob o‘rnida nima qilish kerakligi ko‘rsatiladi. Bitta provayder bilan suhbatlashish uchun chap paneldan uni tanlang.

## Render’da joylashtirish

1. GitHub orqali Render’ga kiring va **New → Blueprint** ni tanlang.
2. `minecraftuz961-hub/Tcore` repository’ni tanlang. Render `render.yaml` sozlamalarini o‘qib web service yaratadi.
3. Render so‘raganda yangi Gemini API kalitini `GEMINI_API_KEY` maxfiy environment variable’iga kiriting. Kalitni GitHub’ga yoki chatga qo‘ymang.
4. Deploy tugagach Render ko‘rsatgan `.onrender.com` manzilidan Tcore’ni oching.

## Sozlamalar

`.env` ichidagi o‘zgaruvchilar:

| O‘zgaruvchi | Vazifasi |
| --- | --- |
| `OPENAI_API_KEY` | ChatGPT uchun API kaliti |
| `GEMINI_API_KEY` | Gemini uchun API kaliti |
| `ANTHROPIC_API_KEY` | Claude uchun API kaliti |
| `OPENAI_MODEL` | OpenAI model nomi (ixtiyoriy) |
| `GEMINI_MODEL` | Gemini model nomi (ixtiyoriy) |
| `ANTHROPIC_MODEL` | Claude model nomi (ixtiyoriy) |
| `PORT` | Server porti (ixtiyoriy, standart: `3000`) |

Provayder modellari o‘zgarishi mumkin; ishlayotgan hisobingizda mavjud model nomini mos o‘zgaruvchiga yozing. API kalitlarni public repository’ga yubormang. Hostingga joylashtirganda kalitlarni hosting xizmatining maxfiy environment variables sozlamalariga kiriting. Tcore Node.js serverida ishlashi kerak; faqat statik hosting yetarli emas.

## Sinov

```sh
npm test
```
