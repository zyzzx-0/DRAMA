# Full Cinema 🇲🇳

Монгол хэлтэй кино сангийн эхний full-stack хувилбар.

## Шаардлага
- Node.js LTS
- Компьютер дээрээ суулгасан npm

## 1. Суулгах
Төслийн үндсэн хавтас (`full-cinema`) дотор Terminal нээгээд:

```bash
npm install
npm run install:all
```

## 2. Серверийн тохиргоо
`server` хавтас дотор `.env.example` файлыг `.env` нэрээр хуулна.
`.env` доторх `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET` утгуудыг өөрийнхөөрөө солино.

Жишээ:
```env
PORT=4000
JWT_SECRET=энд-урт-санамсаргүй-нууц-үг-оруул
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=өөрийн-хүчтэй-нууц-үг
```

## 3. Ажиллуулах
Үндсэн хавтасны Terminal дээр:

```bash
npm run dev
```

- Website: http://localhost:5173
- API: http://localhost:4000/api/health

## 4. Admin-д нэвтрэх
`.env` файлд тохируулсан `ADMIN_EMAIL` болон `ADMIN_PASSWORD` ашиглана.
Admin хэсэгт киноны нэр, тайлбар, төрөл, постер болон видео файл нэмэх боломжтой.

## Анхаарах зүйл
- Кино, постерын файлууд `server/uploads` хавтсанд хадгалагдана.
- Бүртгэл болон киноны мэдээлэл `server/data` хавтсанд JSON хэлбэрээр хадгалагдана.
- Энэ нь локал хөгжүүлэлтийн хувилбар. Олон хэрэглэгчтэй бодит үйлчилгээ болгохын тулд HTTPS, cloud storage, өгөгдлийн сан, backup, rate limit, admin access policy болон хууль ёсны видео түгээлтийн эрхийг тохируулах шаардлагатай.
- Зөвхөн өөрийн эзэмшдэг эсвэл түгээх зөвшөөрөлтэй видео файлаа байршуулна уу.
