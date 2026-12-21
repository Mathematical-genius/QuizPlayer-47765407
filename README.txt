MKM QUIZ V28 — Student only / ผู้เล่น
วิธีติดตั้ง GitHub Pages: แตก ZIP และอัปโหลดไฟล์/โฟลเดอร์ทั้งหมดให้ index.html อยู่ที่ root (หรือ publishing source เดิม) เปิด Settings > Pages > Deploy from a branch > main / (root)
ใช้ Firebase project และ appId เดิมจาก V27.6 ไม่ต้องสร้างฐานข้อมูลใหม่
เปิดผ่าน HTTPS หรือ localhost (ES modules ไม่รองรับ file:// โดยทั่วไป) สำหรับเปิดไฟล์เดี่ยวแบบเดิม ใช้รุ่น Single HTML
ห้ามเอา ZIP Full ไปทับ ZIP Student หรือกลับกันใน repo เดียวโดยไม่ลบไฟล์เก่าที่ไม่ใช้; ใช้ repo แยกสำหรับครูและนักเรียน
ภาพตัวละครและ CSS เป็นไฟล์ภายใน repo; Formula engine และ Live renderer โหลดแบบ on-demand
ไลบรารี Firebase, Tailwind, MathJax และเครื่องมือ CDN ยังต้องใช้อินเทอร์เน็ต
Student: ไม่มี UI จัดการ Admin, ไม่มีคีย์ Gemini ของครู, ไม่มีเครื่องมือสร้างข้อสอบและสแกนของผู้ควบคุม; รองรับทำแบบทดสอบ เข้าร่วม Sync/Live/Team/Group และ Kahoot ตามเดิม
การฝึกเสริมใช้คลังเดิม/ข้อเดิม หากต้องเรียก AI แบบเดิมต้องตั้ง server proxy ผ่าน window.MKMStudentAIEndpoint ก่อน core.js (ไม่รวม backend ใน ZIP)
โหมดผู้เล่นเป็นการแยกหน้าใช้งาน ไม่ใช่ Firebase authorization — ต้องตั้ง Firebase Security Rules ให้ถูกต้อง
