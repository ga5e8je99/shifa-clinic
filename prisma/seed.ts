import { PrismaClient, type Role } from "@prisma/client";
import bcryptjs from "bcryptjs";

const db = new PrismaClient();

// Deterministic PRNG so the demo data is identical on every seed run.
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261212);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];
const int = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;
const chance = (p: number) => rnd() < p;

const MALE_FIRST = ["خالد", "عبدالله", "محمد", "سلطان", "فيصل", "ياسر", "عمر", "طلال", "بندر", "ماجد", "سعود", "ناصر", "تركي", "راكان", "مشعل", "أحمد", "حسن", "زياد"];
const MALE_FIRST_EN = ["Khalid", "Abdullah", "Mohammed", "Sultan", "Faisal", "Yasser", "Omar", "Talal", "Bandar", "Majed", "Saud", "Nasser", "Turki", "Rakan", "Mishal", "Ahmed", "Hassan", "Ziyad"];
const FEMALE_FIRST = ["نورة", "سارة", "ريم", "لمى", "هند", "منى", "عبير", "دانة", "جواهر", "شهد", "رنا", "أمل", "لطيفة", "غادة", "بشاير", "مي", "هيا", "سلمى"];
const FEMALE_FIRST_EN = ["Noura", "Sara", "Reem", "Lama", "Hind", "Mona", "Abeer", "Dana", "Jawaher", "Shahad", "Rana", "Amal", "Latifa", "Ghada", "Bashayer", "Mai", "Haya", "Salma"];
const FAMILY = ["العتيبي", "القحطاني", "الغامدي", "الشهري", "الحربي", "الدوسري", "المطيري", "الزهراني", "السبيعي", "البقمي", "الشمري", "العنزي", "الجهني", "الرشيدي", "الخالدي"];
const FAMILY_EN = ["Al-Otaibi", "Al-Qahtani", "Al-Ghamdi", "Al-Shehri", "Al-Harbi", "Al-Dosari", "Al-Mutairi", "Al-Zahrani", "Al-Subaie", "Al-Baqami", "Al-Shammari", "Al-Anazi", "Al-Juhani", "Al-Rashidi", "Al-Khalidi"];
const CITIES = [
  { ar: "الرياض", en: "Riyadh" },
  { ar: "جدة", en: "Jeddah" },
  { ar: "الدمام", en: "Dammam" },
  { ar: "الخبر", en: "Khobar" },
  { ar: "المدينة المنورة", en: "Madinah" },
];
const INSURERS = ["Bupa Arabia", "Tawuniya", "MedGulf", "Walaa", "Al Rajhi Takaful"];
const BLOOD = ["A_POS", "A_NEG", "B_POS", "B_NEG", "AB_POS", "AB_NEG", "O_POS", "O_NEG"] as const;
const ALLERGIES = ["البنسلين", "Penicillin", "الفول السوداني", "Peanuts", "الأسبرين", "Aspirin", "الغبار", "Dust", "اللاكتوز", "Lactose"];
const CHRONIC = ["السكري من النوع الثاني", "Type 2 diabetes", "ارتفاع ضغط الدم", "Hypertension", "الربو", "Asthma", "قصور الغدة الدرقية", "Hypothyroidism"];

async function reset() {
  await db.auditLog.deleteMany();
  await db.payment.deleteMany();
  await db.invoiceItem.deleteMany();
  await db.invoice.deleteMany();
  await db.prescriptionItem.deleteMany();
  await db.prescription.deleteMany();
  await db.labOrder.deleteMany();
  await db.encounter.deleteMany();
  await db.appointment.deleteMany();
  await db.stockMovement.deleteMany();
  await db.drug.deleteMany();
  await db.labTest.deleteMany();
  await db.patient.deleteMany();
  await db.user.deleteMany();
  await db.doctor.deleteMany();
  await db.department.deleteMany();
  await db.clinic.deleteMany();
}

async function main() {
  if (process.env.SEED_RESET === "0") {
    const clinic = await db.clinic.findFirst();
    if (clinic) {
      const doctors = await db.doctor.findMany({ orderBy: { code: "asc" } });
      const tests = await db.labTest.findMany({ orderBy: { code: "asc" } });
      const allDrugs = await db.drug.findMany({ orderBy: { sku: "asc" } });
      const pats = await db.patient.findMany({ orderBy: { mrn: "asc" } });
      console.log(`Resuming clinical seeding over ${pats.length} patients…`);
      await seedClinical({ clinic, doctors, tests, allDrugs, patients: pats.map((x) => ({ id: x.id, name: x.name, nameAr: x.nameAr })) });
      return;
    }
  }
  console.log("Resetting demo data…");
  await reset();

  const clinic = await db.clinic.create({
    data: {
      name: "Shifa Clinic",
      nameAr: "عيادات شفاء",
      phone: "+966 11 456 7890",
      email: "hello@shifa.demo",
      address: "King Fahd Road, Al Olaya, Riyadh 12211",
      addressAr: "طريق الملك فهد، العليا، الرياض 12211",
      city: "الرياض",
      vatNumber: "310123456700003",
      taxRate: 15,
    },
  });

  const departmentsData = [
    { code: "INT", name: "Internal Medicine", nameAr: "الباطنة", color: "#2563eb" },
    { code: "PED", name: "Pediatrics", nameAr: "الأطفال", color: "#0ea5e9" },
    { code: "DER", name: "Dermatology", nameAr: "الجلدية", color: "#8b5cf6" },
    { code: "DEN", name: "Dentistry", nameAr: "الأسنان", color: "#10b981" },
    { code: "ORT", name: "Orthopedics", nameAr: "العظام", color: "#f59e0b" },
  ];
  await db.department.createMany({ data: departmentsData });
  const departments = await db.department.findMany();

  const doctorsData = [
    { code: "DR-001", name: "Dr. Khalid Al-Mansour", nameAr: "د. خالد المنصور", specialty: "Internal Medicine", specialtyAr: "باطنة عامة", dept: "INT", fee: 300, room: "A-101" },
    { code: "DR-002", name: "Dr. Lina Al-Suwailem", nameAr: "د. لينا السويلم", specialty: "Pediatrics", specialtyAr: "طب الأطفال", dept: "PED", fee: 250, room: "B-203" },
    { code: "DR-003", name: "Dr. Faisal Al-Harbi", nameAr: "د. فيصل الحربي", specialty: "Dermatology", specialtyAr: "الجلدية", dept: "DER", fee: 280, room: "C-105" },
    { code: "DR-004", name: "Dr. Maha Al-Zahrani", nameAr: "د. مها الزهراني", specialty: "Dentistry", specialtyAr: "طب الأسنان", dept: "DEN", fee: 200, room: "D-011" },
    { code: "DR-005", name: "Dr. Yousef Al-Dosari", nameAr: "د. يوسف الدوسري", specialty: "Orthopedics", specialtyAr: "جراحة العظام", dept: "ORT", fee: 350, room: "A-210" },
    { code: "DR-006", name: "Dr. Huda Al-Qahtani", nameAr: "د. هدى القحطاني", specialty: "Endocrinology", specialtyAr: "الغدد الصماء", dept: "INT", fee: 320, room: "A-104" },
    { code: "DR-007", name: "Dr. Omar Al-Shehri", nameAr: "د. عمر الشهري", specialty: "Cardiology", specialtyAr: "القلب", dept: "INT", fee: 400, room: "A-108" },
    { code: "DR-008", name: "Dr. Sara Al-Mutairi", nameAr: "د. سارة المطيري", specialty: "General Practice", specialtyAr: "طب عام", dept: "PED", fee: 180, room: "B-101" },
  ];
  for (const d of doctorsData) {
    const dept = departments.find((x) => x.code === d.dept)!;
    await db.doctor.create({
      data: {
        code: d.code,
        name: d.name,
        nameAr: d.nameAr,
        specialty: d.specialty,
        specialtyAr: d.specialtyAr,
        departmentId: dept.id,
        phone: `+9665${int(10000000, 99999999)}`,
        email: `${d.code.toLowerCase()}@shifa.demo`,
        fee: d.fee,
        room: d.room,
      },
    });
  }
  const doctors = await db.doctor.findMany({ orderBy: { code: "asc" } });

  const hash = await bcryptjs.hash("Demo@1234", 10);
  const users: { email: string; name: string; nameAr: string; role: Role; doctorId?: string }[] = [
    { email: "admin@shifa.demo", name: "Sara Al-Otaibi", nameAr: "سارة العتيبي", role: "ADMIN" },
    { email: "doctor@shifa.demo", name: "Dr. Khalid Al-Mansour", nameAr: "د. خالد المنصور", role: "DOCTOR", doctorId: doctors[0].id },
    { email: "reception@shifa.demo", name: "Noura Al-Harbi", nameAr: "نورة الحربي", role: "RECEPTION" },
    { email: "pharmacy@shifa.demo", name: "Abdullah Al-Qahtani", nameAr: "عبدالله القحطاني", role: "PHARMACIST" },
    { email: "lab@shifa.demo", name: "Reem Al-Dosari", nameAr: "ريم الدوسري", role: "LAB" },
  ];
  for (const u of users) {
    await db.user.create({
      data: { email: u.email, passwordHash: hash, name: u.name, nameAr: u.nameAr, role: u.role, doctorId: u.doctorId ?? null, locale: "ar" },
    });
  }

  const labTests = [
    { code: "CBC", name: "Complete Blood Count", nameAr: "صورة دم كاملة", category: "Hematology", price: 60, hours: 4 },
    { code: "HBA1C", name: "HbA1c", nameAr: "السكر التراكمي", category: "Chemistry", price: 90, hours: 6 },
    { code: "LIPID", name: "Lipid Profile", nameAr: "دهون الدم", category: "Chemistry", price: 110, hours: 6 },
    { code: "TSH", name: "Thyroid Stimulating Hormone", nameAr: "هرمون الغدة الدرقية", category: "Hormones", price: 120, hours: 8 },
    { code: "VITD", name: "Vitamin D", nameAr: "فيتامين د", category: "Hormones", price: 150, hours: 12 },
    { code: "URIN", name: "Urinalysis", nameAr: "تحليل بول", category: "Microbiology", price: 45, hours: 3 },
    { code: "LFT", name: "Liver Function Test", nameAr: "وظائف الكبد", category: "Chemistry", price: 130, hours: 6 },
    { code: "KFT", name: "Kidney Function Test", nameAr: "وظائف الكلى", category: "Chemistry", price: 130, hours: 6 },
  ];
  await db.labTest.createMany({
    data: labTests.map((t) => ({ code: t.code, name: t.name, nameAr: t.nameAr, category: t.category, price: t.price, turnaroundHours: t.hours })),
  });
  const tests = await db.labTest.findMany({ orderBy: { code: "asc" } });

  const drugs = [
    { name: "Paracetamol", nameAr: "باراسيتامول", form: "Tablet", strength: "500 mg", price: 12, cost: 6, stock: 420, reorder: 80 },
    { name: "Amoxicillin", nameAr: "أموكسيسيلين", form: "Capsule", strength: "500 mg", price: 28, cost: 16, stock: 180, reorder: 50 },
    { name: "Metformin", nameAr: "ميتفورمين", form: "Tablet", strength: "850 mg", price: 22, cost: 11, stock: 240, reorder: 60 },
    { name: "Atorvastatin", nameAr: "أتورفاستاتين", form: "Tablet", strength: "20 mg", price: 45, cost: 26, stock: 96, reorder: 40 },
    { name: "Omeprazole", nameAr: "أوميبرازول", form: "Capsule", strength: "20 mg", price: 30, cost: 15, stock: 150, reorder: 50 },
    { name: "Salbutamol", nameAr: "سالبوتامول", form: "Inhaler", strength: "100 mcg", price: 55, cost: 33, stock: 38, reorder: 40 },
    { name: "Cetirizine", nameAr: "سيتيريزين", form: "Tablet", strength: "10 mg", price: 14, cost: 7, stock: 310, reorder: 60 },
    { name: "Ibuprofen", nameAr: "إيبوبروفين", form: "Tablet", strength: "400 mg", price: 16, cost: 8, stock: 260, reorder: 60 },
    { name: "Augmentin", nameAr: "أوجمنتين", form: "Tablet", strength: "1 g", price: 62, cost: 40, stock: 72, reorder: 40 },
    { name: "Ventolin Nebule", nameAr: "فنتولين نبوليزر", form: "Solution", strength: "2.5 mg", price: 34, cost: 20, stock: 12, reorder: 30 },
    { name: "Insulin Glargine", nameAr: "إنسولين جلارجين", form: "Injection", strength: "100 U/mL", price: 180, cost: 130, stock: 26, reorder: 15 },
    { name: "Levothyroxine", nameAr: "ليفوثيروكسين", form: "Tablet", strength: "50 mcg", price: 19, cost: 10, stock: 140, reorder: 40 },
    { name: "Amlodipine", nameAr: "أملوديبين", form: "Tablet", strength: "5 mg", price: 24, cost: 12, stock: 190, reorder: 50 },
    { name: "Losartan", nameAr: "لوسارتان", form: "Tablet", strength: "50 mg", price: 26, cost: 14, stock: 160, reorder: 50 },
    { name: "Vitamin D3", nameAr: "فيتامين د٣", form: "Drops", strength: "1000 IU", price: 38, cost: 22, stock: 88, reorder: 30 },
    { name: "Ferrous Sulfate", nameAr: "حديد", form: "Tablet", strength: "200 mg", price: 18, cost: 9, stock: 210, reorder: 50 },
    { name: "Diclofenac Gel", nameAr: "ديكلوفيناك جل", form: "Cream", strength: "1%", price: 32, cost: 18, stock: 64, reorder: 25 },
    { name: "Chlorhexidine", nameAr: "كلورهيكسيدين", form: "Solution", strength: "0.12%", price: 21, cost: 11, stock: 54, reorder: 25 },
    { name: "Azithromycin", nameAr: "أزيثرومايسين", form: "Tablet", strength: "500 mg", price: 48, cost: 28, stock: 8, reorder: 30 },
    { name: "Prednisolone", nameAr: "بريدنيزولون", form: "Tablet", strength: "5 mg", price: 15, cost: 7, stock: 130, reorder: 40 },
  ];
  for (let i = 0; i < drugs.length; i++) {
    const d = drugs[i];
    const created = await db.drug.create({
      data: {
        sku: `SKU-${String(i + 1).padStart(4, "0")}`,
        name: d.name,
        nameAr: d.nameAr,
        form: d.form,
        strength: d.strength,
        unitPrice: d.price,
        costPrice: d.cost,
        stockQty: d.stock,
        reorderLevel: d.reorder,
        supplier: pick(["NUPCO", "Al-Dawaa Medical", "Nahdi Wholesale", "SPIMACO"]),
        expiryDate: new Date(Date.now() + int(90, 700) * 86400000),
      },
    });
    await db.stockMovement.create({ data: { drugId: created.id, type: "IN", quantity: d.stock, reason: "Opening stock" } });
  }
  const allDrugs = await db.drug.findMany({ orderBy: { sku: "asc" } });

  const patients: { id: string; name: string; nameAr: string }[] = [];
  for (let i = 0; i < 45; i++) {
    const female = chance(0.5);
    const firstIdx = int(0, MALE_FIRST.length - 1);
    const familyIdx = int(0, FAMILY.length - 1);
    const nameAr = `${female ? FEMALE_FIRST[firstIdx] : MALE_FIRST[firstIdx]} ${FAMILY[familyIdx]}`;
    const name = `${female ? FEMALE_FIRST_EN[firstIdx] : MALE_FIRST_EN[firstIdx]} ${FAMILY_EN[familyIdx]}`;
    const city = pick(CITIES);
    const insured = chance(0.65);
    const created = await db.patient.create({
      data: {
        mrn: `MRN-${String(i + 1).padStart(5, "0")}`,
        name,
        nameAr,
        gender: female ? "FEMALE" : "MALE",
        dateOfBirth: new Date(Date.now() - int(1, 78) * 365.25 * 86400000),
        phone: `+9665${int(10000000, 99999999)}`,
        email: chance(0.4) ? `${name.toLowerCase().replace(/[^a-z]/g, ".")}@example.com` : null,
        nationalId: `1${int(100000000, 999999999)}`,
        city: city.ar,
        address: `${pick(["شارع العليا", "طريق الملك عبدالعزيز", "شارع التحلية", "حي النرجس", "حي الملقا"])}`,
        bloodType: pick(BLOOD),
        allergies: chance(0.3) ? pick(ALLERGIES) : null,
        chronicConditions: chance(0.35) ? pick(CHRONIC) : null,
        insuranceProvider: insured ? pick(INSURERS) : null,
        insuranceNumber: insured ? `INS-${int(1000000, 9999999)}` : null,
        emergencyName: `${pick(MALE_FIRST)} ${pick(FAMILY)}`,
        emergencyPhone: `+9665${int(10000000, 99999999)}`,
        createdAt: new Date(Date.now() - int(1, 170) * 86400000),
      },
    });
    patients.push({ id: created.id, name, nameAr });
  }

  console.log(`Seeded clinic, ${departments.length} departments, ${doctors.length} doctors, ${patients.length} patients, ${allDrugs.length} drugs.`);
  await seedClinical({ clinic, doctors, tests, allDrugs, patients });
}

/* clinical activity */

type SeedCtx = {
  clinic: { id: string; taxRate: unknown };
  doctors: { id: string; fee: unknown }[];
  tests: { id: string; price: unknown; code: string }[];
  allDrugs: { id: string; name: string; unitPrice: unknown; stockQty: number }[];
  patients: { id: string; name: string; nameAr: string }[];
};

const DIAGNOSES = [
  { ar: "التهاب البلعوم الحاد", en: "Acute pharyngitis", icd: "J02.9" },
  { ar: "التهاب الجهاز التنفسي العلوي", en: "Viral URTI", icd: "J06.9" },
  { ar: "السكري من النوع الثاني", en: "Type 2 diabetes", icd: "E11.9" },
  { ar: "ارتفاع ضغط الدم", en: "Hypertension", icd: "I10" },
  { ar: "أنيميا نقص الحديد", en: "Iron deficiency anemia", icd: "D50.9" },
  { ar: "الصداع النصفي", en: "Migraine", icd: "G43.9" },
  { ar: "حساسية الأنف", en: "Allergic rhinitis", icd: "J30.4" },
  { ar: "ألم أسفل الظهر", en: "Low back pain", icd: "M54.5" },
  { ar: "التهاب الجلد التحسسي", en: "Allergic dermatitis", icd: "L30.9" },
  { ar: "تسوس الأسنان", en: "Dental caries", icd: "K02.9" },
  { ar: "الربو", en: "Asthma", icd: "J45.9" },
  { ar: "قصور الغدة الدرقية", en: "Hypothyroidism", icd: "E03.9" },
  { ar: "نقص فيتامين د", en: "Vitamin D deficiency", icd: "E55.9" },
  { ar: "التهاب المعدة والأمعاء", en: "Gastroenteritis", icd: "A09" },
  { ar: "التهاب الأذن الوسطى", en: "Otitis media", icd: "H66.9" },
];

const COMPLAINTS = [
  { ar: "ألم في الحلق مع حرارة", en: "Sore throat with fever" },
  { ar: "صداع متكرر منذ أسبوع", en: "Recurrent headache for a week" },
  { ar: "متابعة ضغط وسكري", en: "Follow-up for hypertension and diabetes" },
  { ar: "ألم أسفل الظهر", en: "Lower back pain" },
  { ar: "حكة جلدية", en: "Itchy skin rash" },
  { ar: "ألم في الأسنان", en: "Tooth pain" },
  { ar: "كحة وضيق نفس", en: "Cough and shortness of breath" },
  { ar: "إرهاق وتعب عام", en: "Fatigue and general weakness" },
];

const PLANS = [
  { ar: "مضاد حيوي لمدة ٥ أيام مع مسكن عند اللزوم", en: "Antibiotics for 5 days with analgesia as needed" },
  { ar: "متابعة بعد أسبوعين مع تحليل دم", en: "Review in two weeks with blood work" },
  { ar: "ضبط الجرعة ومراجعة بعد شهر", en: "Dose adjustment, review in one month" },
  { ar: "علاج عرضي وكمادات دافئة", en: "Symptomatic treatment and warm compresses" },
  { ar: "تحاليل مخبرية ثم مراجعة بالنتائج", en: "Lab work then review with results" },
];

async function seedClinical({ clinic, doctors, tests, allDrugs, patients }: SeedCtx) {
  const now = new Date();
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);

  let appointmentCount = 0;
  let encounterCount = 0;
  let prescriptionCount = 0;
  let labCount = 0;
  let invoiceCount = 0;
  let paymentCount = 0;
  let invoiceSeq = await db.invoice.count();
  let rxSeq = await db.prescription.count();
  let labSeq = await db.labOrder.count();

  const stock: Record<string, number> = {};
  for (const d of allDrugs) stock[d.id] = d.stockQty;

  const seededPatients = new Set((await db.appointment.groupBy({ by: ["patientId"] })).map((x) => x.patientId));

  for (const patient of patients) {
    if (seededPatients.has(patient.id)) continue;
    const visits = int(1, 4);
    for (let v = 0; v < visits; v++) {
      const doctor = doctors[int(0, doctors.length - 1)];
      const daysOffset = int(-75, 13);
      const scheduledAt = new Date(startOfToday.getTime() + daysOffset * 86400000);
      scheduledAt.setHours(int(9, 19), pick([0, 15, 30, 45]), 0, 0);

      const isPast = scheduledAt < startOfToday;
      const isToday = scheduledAt >= startOfToday && scheduledAt < new Date(startOfToday.getTime() + 86400000);

      let status: "SCHEDULED" | "CHECKED_IN" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "NO_SHOW" = "SCHEDULED";
      if (isPast) status = chance(0.82) ? "COMPLETED" : chance(0.5) ? "CANCELLED" : "NO_SHOW";
      else if (isToday) status = pick(["SCHEDULED", "CHECKED_IN", "CHECKED_IN", "SCHEDULED", "COMPLETED"] as const);

      const appointment = await db.appointment.create({
        data: {
          patientId: patient.id,
          doctorId: doctor.id,
          scheduledAt,
          durationMin: pick([20, 30, 30, 45]),
          type: pick(["CONSULTATION", "CONSULTATION", "FOLLOW_UP", "PROCEDURE", "TELEMEDICINE"] as const),
          status,
          reason: pick(COMPLAINTS).ar,
        },
      });
      appointmentCount++;

      if (status !== "COMPLETED") continue;

      const dx = pick(DIAGNOSES);
      const encounter = await db.encounter.create({
        data: {
          patientId: patient.id,
          doctorId: doctor.id,
          appointmentId: appointment.id,
          visitDate: scheduledAt,
          chiefComplaint: pick(COMPLAINTS).ar,
          history: chance(0.5) ? pick(["لا يوجد تاريخ مرضي مهم", "تاريخ عائلي لارتفاع الضغط", "حساسية موسمية"]) : null,
          examination: chance(0.6) ? pick(["فحص عام سليم", "احتقان بالحلق", "أزيز بالصدر", "حساسية جلدية موضعية"]) : null,
          diagnosis: `${dx.ar} · ${dx.en}`,
          icd10: dx.icd,
          plan: pick(PLANS).ar,
          vitals: {
            bp: `${int(105, 145)}/${int(65, 95)}`,
            hr: String(int(62, 98)),
            temp: (36 + rnd() * 2).toFixed(1),
            weight: String(int(48, 96)),
            height: String(int(150, 188)),
            spo2: String(int(95, 100)),
            glucose: String(int(85, 160)),
          },
          status: chance(0.8) ? "CLOSED" : "OPEN",
          followUpAt: chance(0.3) ? new Date(scheduledAt.getTime() + int(7, 30) * 86400000) : null,
        },
      });
      encounterCount++;

      const items: { description: string; descriptionAr: string; quantity: number; unitPrice: number }[] = [
        { description: "Consultation", descriptionAr: "كشف طبي", quantity: 1, unitPrice: Number(doctor.fee) },
      ];

      if (chance(0.7)) {
        rxSeq++;
        const drugCount = int(1, 3);
        const chosen: typeof allDrugs = [];
        for (let i = 0; i < drugCount; i++) {
          const d = allDrugs[int(0, allDrugs.length - 1)];
          if (!chosen.find((x) => x.id === d.id)) chosen.push(d);
        }
        const dispensed = chance(0.82);
        const prescription = await db.prescription.create({
          data: {
            code: `RX-${String(rxSeq).padStart(5, "0")}`,
            encounterId: encounter.id,
            patientId: patient.id,
            doctorId: doctor.id,
            status: dispensed ? "DISPENSED" : "ACTIVE",
            dispensedAt: dispensed ? scheduledAt : null,
            notes: chance(0.2) ? "تناول بعد الأكل" : null,
            items: {
              create: chosen.map((d) => {
                const qty = int(10, 30);
                return {
                  drugId: d.id,
                  dosage: pick(["1 tab", "2 tabs", "5 ml", "1 puff"]),
                  frequency: pick(["1x", "2x", "3x"]),
                  durationDays: int(3, 14),
                  quantity: qty,
                };
              }),
            },
          },
        });
        prescriptionCount++;

        if (dispensed) {
          const rxItems = await db.prescriptionItem.findMany({ where: { prescriptionId: prescription.id } });
          for (const item of rxItems) {
            const take = Math.min(stock[item.drugId] ?? 0, item.quantity);
            if (take > 0) {
              stock[item.drugId] -= take;
              await db.stockMovement.create({
                data: { drugId: item.drugId, type: "OUT", quantity: take, reason: `Prescription ${prescription.code}`, refType: "Prescription", refId: prescription.id },
              });
            }
            const drug = allDrugs.find((d) => d.id === item.drugId)!;
            items.push({
              description: `${drug.name}`,
              descriptionAr: drug.name,
              quantity: take,
              unitPrice: Number(drug.unitPrice),
            });
          }
        }
      }

      if (chance(0.45)) {
        const testCount = int(1, 2);
        for (let i = 0; i < testCount; i++) {
          const test = tests[int(0, tests.length - 1)];
          labSeq++;
          const done = chance(0.6);
          const collected = done || chance(0.5);
          await db.labOrder.create({
            data: {
              code: `LAB-${String(labSeq).padStart(5, "0")}`,
              patientId: patient.id,
              doctorId: doctor.id,
              encounterId: encounter.id,
              testId: test.id,
              status: done ? "COMPLETED" : collected ? "COLLECTED" : "ORDERED",
              priority: pick(["ROUTINE", "ROUTINE", "ROUTINE", "URGENT", "STAT"] as const),
              orderedAt: scheduledAt,
              collectedAt: collected ? new Date(scheduledAt.getTime() + 3600000) : null,
              resultAt: done ? new Date(scheduledAt.getTime() + 7200000) : null,
              resultValue: done
                ? pick(["Hb 13.8 g/dL", "HbA1c 6.4 %", "LDL 118 mg/dL", "TSH 2.1 mIU/L", "Vit D 22 ng/mL", "Normal", "WBC 7.2 x10^9/L", "Creatinine 0.9 mg/dL"])
                : null,
              resultNotes: done && chance(0.3) ? "ضمن المعدل الطبيعي" : null,
            },
          });
          labCount++;
          if (chance(0.8)) {
            items.push({ description: test.code, descriptionAr: test.code, quantity: 1, unitPrice: Number(test.price) });
          }
        }
      }

      const subtotal = items.reduce((acc, it) => acc + it.quantity * it.unitPrice, 0);
      if (subtotal <= 0) continue;
      const discount = chance(0.15) ? Math.round(subtotal * 0.1) : 0;
      const taxRate = Number(clinic.taxRate ?? 15);
      const taxable = Math.max(0, subtotal - discount);
      const taxAmount = Math.round(taxable * taxRate) / 100;
      const total = Math.round((taxable + taxAmount) * 100) / 100;
      invoiceSeq++;
      const roll = rnd();
      const paidAmount = roll < 0.75 ? total : roll < 0.88 ? Math.round(total * 0.5 * 100) / 100 : 0;
      const invoiceStatus = paidAmount >= total ? "PAID" : paidAmount > 0 ? "PARTIAL" : "UNPAID";

      const invoice = await db.invoice.create({
        data: {
          number: `INV-${scheduledAt.getFullYear()}-${String(invoiceSeq).padStart(5, "0")}`,
          patientId: patient.id,
          encounterId: encounter.id,
          issuedAt: scheduledAt,
          status: invoiceStatus,
          subtotal,
          discount,
          taxRate,
          taxAmount,
          total,
          paidAmount,
          items: { create: items.map((it) => ({ ...it, total: it.quantity * it.unitPrice })) },
        },
      });
      invoiceCount++;

      if (paidAmount > 0) {
        await db.payment.create({
          data: {
            invoiceId: invoice.id,
            amount: paidAmount,
            method: pick(["CASH", "CARD", "CARD", "INSURANCE", "TRANSFER"] as const),
            paidAt: scheduledAt,
            reference: chance(0.3) ? `REF-${int(100000, 999999)}` : null,
          },
        });
        paymentCount++;
      }
    }
  }

  for (const d of allDrugs) {
    if (stock[d.id] !== d.stockQty) await db.drug.update({ where: { id: d.id }, data: { stockQty: stock[d.id] } });
  }

  console.log(
    `Clinical data: ${appointmentCount} appointments, ${encounterCount} encounters, ${prescriptionCount} prescriptions, ${labCount} lab orders, ${invoiceCount} invoices, ${paymentCount} payments.`
  );
}

main()
  .then(() => console.log("Seed complete."))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
