export default function About() {
  return (
    <main className="min-h-screen px-6 py-16">
      <div className="max-w-2xl mx-auto">
        <h1 className="font-aref text-3xl text-tulip-purple mb-6">عن الأداة</h1>

        <section className="prose prose-sm max-w-none mb-8">
          <h2 className="font-aref text-xl mb-2">عن المشروع</h2>
          <p>
            أداة مستقلّة لإصدار شهادات مسابقات القرآن وتصميم لوحات الآيات.
            القالب الافتراضي للشهادات يخدم مسابقة <strong>مدرسة توليب الدولية</strong> السنوية،
            لكن مولِّد لوحات الآيات عام لجميع الاستخدامات. التطوير والصيانة جهد مستقل
            ولا يصدر عن المدرسة.
          </p>
        </section>

        <section className="prose prose-sm max-w-none mb-8">
          <h2 className="font-aref text-xl mb-2">المصادر</h2>
          <p>
            نص القرآن الكريم مصدره مشروع{' '}
            <a
              href="https://tanzil.net"
              className="text-tulip-blue underline"
              rel="noopener noreferrer"
              target="_blank"
            >
              Tanzil
            </a>{' '}
            — رواية حفص عن عاصم، بنص النسخ العثماني.
            الاستخدام هنا تعليمي غير تجاري وفق شروط المشروع.
          </p>
        </section>

        <section className="prose prose-sm max-w-none mb-8">
          <h2 className="font-aref text-xl mb-2">الخطوط</h2>
          <p>
            الخطوط العربية محمَّلة محليًّا عبر <code>next/font/google</code>:
            Cairo و Amiri و Scheherazade New و Noto Naskh Arabic و Lateef و Aref Ruqaa.
          </p>
        </section>

        <section className="prose prose-sm max-w-none">
          <h2 className="font-aref text-xl mb-2">الترخيص</h2>
          <p>
            البرنامج نفسه تحت ترخيص MIT (انظر ملف <code>LICENSE</code>).
            النصوص القرآنية والخطوط لها تراخيص مستقلة من مصادرها.
          </p>
        </section>
      </div>
    </main>
  );
}
