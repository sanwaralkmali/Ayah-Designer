import Link from 'next/link';

export default function Landing() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-16">
      <div className="max-w-2xl w-full text-center">
        <h1 className="font-aref text-4xl md:text-5xl text-[color:var(--primary)] mb-4">
          أدوات القرآن
        </h1>
        <p className="text-gray-600 mb-12 text-lg">
          مولِّد شهادات حفظ القرآن ومصمِّم لوحات الآيات
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Link
            href="/cert"
            className="block rounded-lg border-2 border-tulip-purple bg-white p-8 hover:bg-tulip-purple hover:text-white transition"
          >
            <div className="font-aref text-2xl mb-2">شهادات المسابقة</div>
            <div className="text-sm">قالب لمسابقة مدرسة توليب الدولية — A4 أفقي.</div>
          </Link>
          <Link
            href="/verse"
            className="block rounded-lg border-2 border-[color:var(--primary)] bg-white p-8 hover:bg-[color:var(--primary)] hover:text-white transition"
          >
            <div className="font-aref text-2xl mb-2">لوحات الآيات</div>
            <div className="text-sm">مصمِّم لوحات الآيات بخلفيات وألوان متناغمة — عام لجميع الاستخدامات.</div>
          </Link>
        </div>
      </div>
    </main>
  );
}
