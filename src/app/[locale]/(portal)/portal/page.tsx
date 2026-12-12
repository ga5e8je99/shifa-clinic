import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarCheck2,
  CalendarClock,
  Clock,
  FileCheck2,
  FlaskConical,
  HeartPulse,
  HelpCircle,
  Lock,
  MapPin,
  PhoneCall,
  Pill,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { db } from "@/lib/db";
import { getT } from "@/lib/dict";
import { money } from "@/lib/format";
import { isLocale, type Locale } from "@/lib/locale";
import { requirePatient } from "@/lib/session";
import {
  DoctorsShowcase,
  type PortalDepartment,
  type PortalDoctor,
} from "@/components/portal/doctors-showcase";
import { PortalFaq } from "@/components/portal/portal-faq";

export const dynamic = "force-dynamic";

const SERVICE_CARDS = [
  {
    category: "clinic",
    image: "/images/portal/hero-clinic.jpg",
    icon: Stethoscope,
    accent: "bg-sky-500/90",
    arTitle: "العيادات القريبة",
    enTitle: "Nearby Clinics",
    arDesc: "اعثر على أقرب العيادات والأطباء المتخصصين في محافظتك",
    enDesc: "Find specialist clinics and doctors across your governorate",
  },
  {
    category: "hospital",
    image: "/images/portal/service-hospital.jpg",
    icon: Building2,
    accent: "bg-rose-500/90",
    arTitle: "المستشفيات",
    enTitle: "Hospitals",
    arDesc: "استعرض المستشفيات ومراكز الطوارئ بالعنوان واللوكيشن",
    enDesc: "Browse hospitals and emergency centers with full location details",
  },
  {
    category: "pharmacy",
    image: "/images/portal/service-pharmacy.jpg",
    icon: Pill,
    accent: "bg-emerald-500/90",
    arTitle: "الصيدليات القريبة",
    enTitle: "Pharmacies",
    arDesc: "تعرّف على الصيدليات القريبة ومواعيد عملها وأرقام التواصل",
    enDesc: "Discover nearby pharmacies with working hours and contacts",
  },
  {
    category: "lab",
    image: "/images/portal/service-lab.jpg",
    icon: FlaskConical,
    accent: "bg-violet-500/90",
    arTitle: "معامل التحاليل",
    enTitle: "Diagnostic Labs",
    arDesc: "ابحث عن معامل التحاليل الطبية ومراكز الفحوصات في محافظتك",
    enDesc: "Search diagnostic laboratories and testing centers near you",
  },
] as const;

const HOW_IT_WORKS = [
  {
    step: "01",
    icon: Stethoscope,
    tone: "bg-sky-500/10 text-sky-600",
    arTitle: "اختر التخصص أو المرفق الطبي",
    enTitle: "Pick a specialty or facility",
    arDesc: "تصفح الأطباء حسب القسم أو استعرض المستشفيات والعيادات والمعامل والصيدليات على مستوى محافظتك.",
    enDesc: "Browse doctors by department or explore hospitals, clinics, labs, and pharmacies across your governorate.",
  },
  {
    step: "02",
    icon: CalendarCheck2,
    tone: "bg-emerald-500/10 text-emerald-600",
    arTitle: "احجز موعدك في ثوانٍ",
    enTitle: "Book in seconds",
    arDesc: "حدد اليوم والوقت المناسبين ونوع الزيارة (كشف، متابعة، أو استشارة عن بُعد) بدون مكالمات أو انتظار.",
    enDesc: "Choose your preferred date, time, and visit type (consultation, follow-up, or telemedicine) without waiting.",
  },
  {
    step: "03",
    icon: FileCheck2,
    tone: "bg-violet-500/10 text-violet-600",
    arTitle: "تابع روشتاتك وتحاليلك",
    enTitle: "Track prescriptions & labs",
    arDesc: "كل روشتاتك ونتائج تحاليلك وفواتيرك محفوظة في حسابك لتصل إليها في أي وقت ومن أي جهاز.",
    enDesc: "All your prescriptions, lab results, and invoices stay organized in your account anytime, anywhere.",
  },
] as const;

const WHY_SHIFA = [
  {
    icon: ShieldCheck,
    tone: "bg-primary/10 text-primary",
    arTitle: "خصوصية وأمان كامل",
    enTitle: "Complete Privacy",
    arDesc: "ملفك الطبي مشفّر ولا يمكن الوصول إليه إلا عبر حسابك الشخصي والطاقم الطبي المختص.",
    enDesc: "Your health records are strictly protected and accessible only to you and authorized clinicians.",
  },
  {
    icon: MapPin,
    tone: "bg-rose-500/10 text-rose-600",
    arTitle: "دليل شامل لكل المحافظات",
    enTitle: "Nationwide Directory",
    arDesc: "ابحث تلقائياً في محافظتك أو انتقل لأي محافظة أخرى لمعرفة العناوين واللوكيشن والمواعيد.",
    enDesc: "Automatically browse your governorate or search any other area with addresses and hours.",
  },
  {
    icon: Clock,
    tone: "bg-amber-500/10 text-amber-600",
    arTitle: "توفير للوقت والجهد",
    enTitle: "Save Time Every Visit",
    arDesc: "احجز وعدّل وألغِ مواعيدك إلكترونياً وتابع نتائج تحاليلك بمجرد صدورها دون زيارة إضافية.",
    enDesc: "Book or cancel appointments online and check lab results as soon as they are published.",
  },
  {
    icon: Lock,
    tone: "bg-emerald-500/10 text-emerald-600",
    arTitle: "مسار علاجي متكامل",
    enTitle: "Connected Care Journey",
    arDesc: "من الكشف إلى الروشتة والتحليل والفاتورة، كل خطوة مرتبطة بسلاسة داخل نظام واحد.",
    enDesc: "From consultation to prescription, lab test, and invoice — every step stays seamlessly linked.",
  },
] as const;

const HEALTH_TIPS = [
  {
    tagAr: "وقاية",
    tagEn: "Prevention",
    image: "/images/portal/service-lab.jpg",
    arTitle: "أهمية الفحص الدوري والتحاليل السنوية",
    enTitle: "Why annual checkups & lab panels matter",
    arDesc: "إجراء تحاليل صورة الدم والسكر والدهون مرة سنوياً يساعد في الاكتشاف المبكر وتفادي المضاعفات.",
    enDesc: "Routine blood count, glucose, and lipid screenings once a year catch silent changes early.",
  },
  {
    tagAr: "تنظيم العلاج",
    tagEn: "Medication",
    image: "/images/portal/service-pharmacy.jpg",
    arTitle: "الالتزام بمواعيد الجرعات الدوائية",
    enTitle: "Staying consistent with your prescriptions",
    arDesc: "احتفظ بروشتاتك الرقمية دائماً وتأكد من مراجعة الجرعات والتداخلات مع الطبيب أو الصيدلي.",
    enDesc: "Keep your digital prescriptions handy and double-check dosages and interactions with your doctor.",
  },
  {
    tagAr: "متابعة صحية",
    tagEn: "Wellness",
    image: "/images/portal/service-hospital.jpg",
    arTitle: "متى تحتاج استشارة فورية أو طوارئ؟",
    enTitle: "Knowing when to seek urgent medical care",
    arDesc: "لا تؤجل زيارة الطبيب عند ظهور آلام الصدر أو ضيق التنفس أو ارتفاع الحرارة المستمر.",
    enDesc: "Never delay care for chest pain, shortness of breath, or persistent high fever.",
  },
] as const;

export default async function PortalOverviewPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const l: Locale = isLocale(locale) ? locale : "ar";
  const isAr = l === "ar";
  const t = getT(l);
  await requirePatient(l);
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  const [departmentsRaw, doctorsRaw] = await Promise.all([
    db.department.findMany({ orderBy: { name: "asc" } }),
    db.doctor.findMany({
      where: { active: true },
      include: { department: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const departments: PortalDepartment[] = departmentsRaw.map((d) => ({
    id: d.id,
    name: d.name,
    nameAr: d.nameAr,
    color: d.color,
  }));

  const doctors: PortalDoctor[] = doctorsRaw.map((d) => ({
    id: d.id,
    name: d.name,
    nameAr: d.nameAr,
    specialty: d.specialty,
    specialtyAr: d.specialtyAr,
    feeFormatted: money(d.fee, l),
    room: d.room,
    departmentId: d.departmentId,
    departmentName: d.department.name,
    departmentNameAr: d.department.nameAr,
    departmentColor: d.department.color,
  }));

  const faqItems = isAr
    ? [
        {
          question: "كيف أحجز موعداً مع طبيب في العيادة؟",
          answer:
            "يمكنك اختيار الطبيب مباشرة من قسم «فريقنا الطبي والتخصصات» في الصفحة الرئيسية والضغط على «احجز الآن»، أو الدخول إلى صفحة «مواعيدي» لاختيار الطبيب واليوم والوقت المناسبين وتأكيد الحجز فوراً.",
        },
        {
          question: "كيف أبحث عن المستشفيات أو المعامل أو الصيدليات في محافظتي؟",
          answer:
            "في قسم «دليل المرافق الطبية بالمحافظات» اضغط على «محافظتي الحالية» ليتم تحديد محافظتك تلقائياً وعرض كل المرافق بها، أو اكتب اسم أي محافظة أخرى في خانة البحث، ثم اضغط على أي بطاقة لعرض العنوان واللوكيشن والمواعيد ورقم التواصل.",
        },
        {
          question: "أين أجد روشتاتي ونتائج تحاليلي وفواتيري؟",
          answer:
            "ستجد في الشريط العلوي صفحات مخصصة لـ «مواعيدي»، «روشتاتي»، «تحاليلي»، و«فواتيري»، وتُحدَّث جميعها تلقائياً بمجرد تسجيل الطبيب أو المختبر أو الاستقبال لأي إجراء جديد.",
        },
        {
          question: "هل يمكنني إلغاء موعد بعد حجزه؟",
          answer:
            "نعم، يمكنك الدخول إلى صفحة «مواعيدي» والضغط على زر «إلغاء الموعد» بجانب أي موعد في حالة «محجوز» بكل سهولة.",
        },
      ]
    : [
        {
          question: "How do I book an appointment with a doctor?",
          answer:
            "Pick any doctor from the 'Our Doctors & Specialties' section and click 'Book Now', or visit the 'My Appointments' page to select a doctor, date, and visit type.",
        },
        {
          question: "How can I find hospitals, labs, or pharmacies in my governorate?",
          answer:
            "In the Governorate Healthcare Directory section, click 'My Governorate' to detect your governorate automatically, or type any other governorate name, then tap any card for address, location, hours, and phone details.",
        },
        {
          question: "Where can I view my prescriptions, lab results, and invoices?",
          answer:
            "Use the top navigation links ('My Appointments', 'My Prescriptions', 'My Lab Results', 'My Invoices'). Everything updates automatically as soon as your care team records it.",
        },
        {
          question: "Can I cancel a booked appointment?",
          answer:
            "Yes, open 'My Appointments' and click 'Cancel appointment' next to any scheduled visit.",
        },
      ];

  return (
    <div className="overflow-x-clip">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-primary/[0.06] via-background to-background">
        <div className="animate-shimmer-glow pointer-events-none absolute -top-24 start-1/4 size-96 rounded-full bg-primary/15 blur-3xl" />
        <div className="animate-shimmer-glow pointer-events-none absolute -bottom-24 end-1/4 size-80 rounded-full bg-sky-400/15 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          {/* Copy Column */}
          <div className="space-y-6 lg:col-span-6">
            <h1 className="animate-fade-up text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl">
              {isAr ? (
                <>
                  رعايتك الصحية{" "}
                  <span className="bg-gradient-to-l from-primary to-sky-500 bg-clip-text text-transparent">
                    أقرب وأسهل
                  </span>{" "}
                  في كل وقت
                </>
              ) : (
                <>
                  Your healthcare,{" "}
                  <span className="bg-gradient-to-r from-primary to-sky-500 bg-clip-text text-transparent">
                    closer &amp; simpler
                  </span>{" "}
                  every day
                </>
              )}
            </h1>

            <p className="animate-fade-up-2 max-w-xl text-base leading-relaxed text-muted-foreground">
              {isAr
                ? "اختر طبيبك واحجز موعدك في ثوانٍ، واستعرض جميع المستشفيات والعيادات ومعامل التحاليل والصيدليات على مستوى محافظتك أو أي محافظة أخرى مع كافة التفاصيل."
                : "Choose your doctor and book in seconds, and browse all hospitals, clinics, diagnostic labs, and pharmacies across your governorate or any other with full details."}
            </p>

            <div className="animate-fade-up-3 flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#doctors-showcase"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-md shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-primary/90"
              >
                <Stethoscope className="size-4" />
                <span>{isAr ? "تصفح الأطباء واحجز موعد" : "Browse doctors & book"}</span>
              </a>
              <Link
                href={`/${l}/portal/nearby`}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-border bg-card px-6 text-sm font-semibold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:text-primary"
              >
                <MapPin className="size-4" />
                <span>{isAr ? "المرافق الطبية القريبة" : "Find nearby care"}</span>
              </Link>
            </div>

            <div className="animate-fade-up-3 flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-emerald-600" />
                {isAr ? "ملف طبي خاص وآمن" : "Private & secure health file"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <HeartPulse className="size-4 text-rose-500" />
                {isAr ? "حجز فوري ومتابعة مستمرة" : "Instant booking & follow-ups"}
              </span>
            </div>
          </div>

          {/* Visual Showcase Column */}
          <div className="animate-fade-up-2 relative lg:col-span-6">
            <div className="group relative overflow-hidden rounded-[2rem] border border-border/60 bg-card shadow-2xl shadow-primary/10">
              <img
                src="/images/portal/hero-clinic.jpg"
                alt={isAr ? "رعاية طبية حديثة في شفاء" : "Modern healthcare at Shifa"}
                className="aspect-[16/11] w-full object-cover transition duration-700 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent" />
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-9 text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            {isAr ? "كيف يعمل شفاء؟" : "How Shifa Works"}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {isAr ? "3 خطوات بسيطة لرعايتك الصحية" : "3 simple steps to better care"}
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {HOW_IT_WORKS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                style={{ animationDelay: `${idx * 90}ms` }}
                className="animate-fade-up relative overflow-hidden rounded-3xl border border-border/70 bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              >
                <span className="pointer-events-none absolute end-5 top-4 font-mono text-4xl font-black text-muted/60">
                  {item.step}
                </span>
                <span className={`inline-flex size-12 items-center justify-center rounded-2xl ${item.tone}`}>
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-4 text-base font-extrabold text-foreground">
                  {isAr ? item.arTitle : item.enTitle}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {isAr ? item.arDesc : item.enDesc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* DOCTORS & SPECIALTIES SHOWCASE + DIRECT BOOKING */}
      <section
        id="doctors-showcase"
        className="scroll-mt-20 border-t border-border/50 bg-muted/20 py-14"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                {isAr ? "فريقنا الطبي والتخصصات" : "Our Doctors & Specialties"}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {isAr ? "اختر طبيبك واحجز موعدك مباشرة" : "Choose your doctor & book directly"}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {isAr
                  ? "صفّي حسب القسم أو ابحث بالاسم والتخصص، واضغط «احجز الآن» لتأكيد موعدك فوراً."
                  : "Filter by department or search by name and specialty, then tap Book Now to schedule immediately."}
              </p>
            </div>
            <Link
              href={`/${l}/portal/appointments`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              <span>{t("portal.nav.appointments")}</span>
              <Arrow className="size-4" />
            </Link>
          </div>

          <DoctorsShowcase
            locale={l}
            departments={departments}
            doctors={doctors}
            labels={{
              allDepartments: t("common.all"),
              searchPlaceholder: isAr
                ? "ابحث باسم الطبيب أو التخصص..."
                : "Search by doctor or specialty...",
              bookNow: isAr ? "احجز الآن" : "Book Now",
              feeLabel: t("doctors.fee"),
              roomLabel: t("doctors.room"),
              noDoctorsYet: isAr
                ? "لا يوجد أطباء مضافون في العيادة حالياً"
                : "No doctors have been added to the clinic yet",
              noDoctorsHint: isAr
                ? "بمجرد إضافة الأطباء والأقسام من لوحة مدير النظام، سيظهرون هنا تلقائياً مع إمكانية الحجز المباشر."
                : "Once the administrator adds departments and doctors, they will appear here automatically for direct booking.",
              noMatch: isAr
                ? "لا توجد نتائج مطابقة لبحثك في هذا التخصص."
                : "No doctors matched your filter.",
              modalTitle: t("portal.bookAppointment"),
              when: t("appointments.when"),
              type: t("appointments.type"),
              reason: t("appointments.reason"),
              reasonPlaceholder: isAr ? "مثال: كشف عام أو متابعة دورية" : "e.g. General checkup or follow-up",
              confirmBooking: isAr ? "تأكيد الحجز" : "Confirm Booking",
              cancel: t("common.cancel"),
              types: {
                CONSULTATION: t("appointments.type.CONSULTATION"),
                FOLLOW_UP: t("appointments.type.FOLLOW_UP"),
                PROCEDURE: t("appointments.type.PROCEDURE"),
                TELEMEDICINE: t("appointments.type.TELEMEDICINE"),
              },
            }}
          />
        </div>
      </section>

      {/* VISUAL SERVICE CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              {isAr ? "استكشف بالقرب منك" : "Explore Near You"}
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {isAr ? "المرافق الطبية القريبة من موقعك" : "Medical facilities near your location"}
            </h2>
          </div>
          <Link
            href={`/${l}/portal/nearby`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            <span>{isAr ? "افتح دليل المحافظات الكامل" : "Open full directory"}</span>
            <Arrow className="size-4" />
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICE_CARDS.map((card, idx) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.category}
                href={`/${l}/portal/nearby?category=${card.category}`}
                style={{ animationDelay: `${idx * 80}ms` }}
                className="animate-fade-up group relative flex flex-col overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm transition duration-300 hover:-translate-y-1.5 hover:shadow-xl"
              >
                <div className="relative aspect-[16/11] w-full overflow-hidden">
                  <img
                    src={card.image}
                    alt={isAr ? card.arTitle : card.enTitle}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/15 to-transparent" />
                  <span
                    className={`absolute top-3.5 start-3.5 flex size-10 items-center justify-center rounded-2xl text-white shadow-md ${card.accent}`}
                  >
                    <Icon className="size-5" />
                  </span>
                  <h3 className="absolute bottom-3.5 start-4 end-4 text-lg font-extrabold text-white">
                    {isAr ? card.arTitle : card.enTitle}
                  </h3>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {isAr ? card.arDesc : card.enDesc}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-primary transition group-hover:gap-2.5">
                    <span>{isAr ? "ابحث الآن" : "Search nearby"}</span>
                    <Arrow className="size-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* WHY SHIFA SECTION */}
      <section className="border-t border-border/50 bg-muted/20 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-9 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            {isAr ? "لماذا تختار شفاء؟" : "Why Choose Shifa"}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {isAr ? "تجربة طبية حديثة صُممت لراحتك" : "A modern care experience built around you"}
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_SHIFA.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.enTitle}
                style={{ animationDelay: `${idx * 75}ms` }}
                className="animate-fade-up rounded-3xl border border-border/70 bg-card p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
              >
                <span className={`inline-flex size-11 items-center justify-center rounded-2xl ${feat.tone}`}>
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-4 text-sm font-extrabold text-foreground">
                  {isAr ? feat.arTitle : feat.enTitle}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {isAr ? feat.arDesc : feat.enDesc}
                </p>
              </div>
            );
          })}
        </div>
        </div>
      </section>

      {/* HEALTH TIPS & AWARENESS SECTION */}
      <section className="border-t border-border/50 bg-background py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-primary">
                {isAr ? "توعية وإرشادات" : "Health & Wellness"}
              </p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {isAr ? "نصائح طبية لحياة أكثر صحة" : "Medical tips for healthier living"}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Activity className="size-4 text-primary" />
              {isAr ? "محتوى إرشادي عام" : "General guidance"}
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {HEALTH_TIPS.map((tip, idx) => (
              <article
                key={tip.enTitle}
                style={{ animationDelay: `${idx * 80}ms` }}
                className="animate-fade-up group overflow-hidden rounded-3xl border border-border/70 bg-card shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[16/10] overflow-hidden">
                  <img
                    src={tip.image}
                    alt={isAr ? tip.arTitle : tip.enTitle}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                  <span className="absolute top-3.5 start-3.5 rounded-full bg-background/90 px-3 py-1 text-[11px] font-bold text-primary backdrop-blur">
                    {isAr ? tip.tagAr : tip.tagEn}
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-base font-extrabold leading-snug text-foreground">
                    {isAr ? tip.arTitle : tip.enTitle}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {isAr ? tip.arDesc : tip.enDesc}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 inline-flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <HelpCircle className="size-5" />
          </div>
          <p className="text-xs font-bold uppercase tracking-wider text-primary">
            {isAr ? "الأسئلة الشائعة" : "Frequently Asked Questions"}
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
            {isAr ? "إجابات سريعة على استفساراتك" : "Quick answers to common questions"}
          </h2>
        </div>
        <PortalFaq items={faqItems} />
      </section>

      {/* FINAL CTA BANNER */}
      <section className="mx-auto max-w-7xl px-4 pb-8 pt-2 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-l from-primary via-primary to-sky-600 p-8 text-primary-foreground shadow-xl sm:p-12">
          <div className="pointer-events-none absolute -end-20 -top-20 size-72 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 start-10 size-64 rounded-full bg-sky-300/20 blur-3xl" />

          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {isAr
                  ? "صحتك أولويتنا — ابدأ حجزك أو ابحث عن أقرب مرفق الآن"
                  : "Your health comes first — book a visit or find nearby care now"}
              </h2>
              <p className="mt-2 text-sm text-primary-foreground/80">
                {isAr
                  ? "احجز موعدك مع نخبة الأطباء في ثوانٍ، وفي الحالات الطارئة تواصل فوراً مع رقم الإسعاف 123."
                  : "Schedule your visit in seconds. In case of an emergency, contact your local emergency hotline immediately."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={`/${l}/portal/appointments`}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-primary shadow-md transition hover:-translate-y-0.5 hover:bg-white/95"
              >
                <CalendarClock className="size-4" />
                <span>{t("portal.bookAppointment")}</span>
              </Link>
              <Link
                href={`/${l}/portal/nearby`}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20"
              >
                <PhoneCall className="size-4" />
                <span>{isAr ? "دليل المحافظات" : "Governorate Directory"}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
