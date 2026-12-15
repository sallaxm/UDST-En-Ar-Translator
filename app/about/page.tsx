"use client";

import { SiteHeader } from "../components/SiteHeader";
import { useUiLanguage } from "../components/useUiLanguage";

const aboutText = {
  en: {
    title: "About",
    howItWorksTitle: "How it works",
    howItWorksBody:
      "Upload a phone photo, screenshot, PDF, Word or PowerPoint file of your lecture material, or paste the text. For each one you get:",
    howItWorksList: [
      "A simple English explanation",
      "An explanation in Arabic",
      "A full Arabic translation",
      "Key academic terms with their Arabic meaning",
    ],
    privacyTitle: "Privacy",
    privacyBody:
      "Uploaded files and pasted text are sent to the free tiers of the Google Gemini and Mistral AI services to generate the explanation and translation. This site does not store your lecture materials or personal information, but on these free tiers Google and Mistral may use submitted content to improve their products.",
    privacyNote: "Do not upload sensitive or personal data.",
    termsTitle: "Terms and Conditions",
    termsList: [
      'This tool is provided on an "as is" basis for educational support and may produce incorrect, incomplete, or outdated results.',
      "You are responsible for reviewing all generated content before using it in study, assignments, or communication.",
      "Do not upload confidential, personal, or legally restricted documents.",
      "By using this app, you agree that the maintainers are not liable for decisions made based on generated outputs.",
    ],
    independenceTitle: "Independence",
    independenceBody:
      "This project is an independent tool created to help students understand English lecture material more easily.",
    independenceNote:
      "It is not affiliated with, endorsed by, or operated by any university or educational institution.",
  },
  ar: {
    title: "عن الموقع",
    howItWorksTitle: "كيف يعمل",
    howItWorksBody:
      "ارفع صورة من الهاتف أو لقطة شاشة أو ملف PDF أو Word أو PowerPoint من مادة المحاضرة، أو الصق النص مباشرة. ستحصل على:",
    howItWorksList: [
      "شرح مبسط باللغة الإنجليزية",
      "شرح باللغة العربية",
      "ترجمة عربية مباشرة",
      "مصطلحات أكاديمية أساسية مع معناها بالعربية",
    ],
    privacyTitle: "الخصوصية",
    privacyBody:
      "تُرسل الملفات المرفوعة والنصوص الملصقة إلى الخطط المجانية من خدمتي Gemini (من Google) وMistral للذكاء الاصطناعي لإنتاج الشرح والترجمة. لا يحفظ هذا الموقع مواد المحاضرات أو المعلومات الشخصية، لكن قد تستخدم Google وMistral المحتوى المرسل عبر الخطط المجانية لتحسين خدماتهما.",
    privacyNote: "يرجى عدم رفع بيانات حساسة أو شخصية.",
    termsTitle: "الشروط والأحكام",
    termsList: [
      "هذه الأداة مقدّمة كما هي لأغراض تعليمية، وقد تنتج نتائج غير دقيقة أو غير مكتملة أو قديمة.",
      "أنت مسؤول عن مراجعة جميع النتائج قبل استخدامها في الدراسة أو الواجبات أو المراسلات.",
      "يرجى عدم رفع مستندات سرية أو شخصية أو مقيدة قانونيًا.",
      "باستخدامك للتطبيق، فإنك توافق على أن القائمين عليه غير مسؤولين عن القرارات المعتمدة على النتائج المولدة.",
    ],
    independenceTitle: "الاستقلالية",
    independenceBody:
      "هذا المشروع أداة مستقلة تم إنشاؤها لمساعدة الطلاب على فهم مواد المحاضرات الإنجليزية بشكل أسهل.",
    independenceNote:
      "هذا الموقع غير تابع لأي جامعة أو جهة تعليمية، وغير معتمد أو مُدار من قبلها.",
  },
} as const;

export default function AboutPage() {
  const { language, toggleLanguage } = useUiLanguage();
  const t = aboutText[language];

  const sections = [
    { title: t.howItWorksTitle, body: t.howItWorksBody, list: t.howItWorksList },
    { title: t.privacyTitle, body: t.privacyBody, note: t.privacyNote },
    { title: t.termsTitle, list: t.termsList },
    { title: t.independenceTitle, body: t.independenceBody, note: t.independenceNote },
  ];

  return (
    <div className="min-h-dvh">
      <SiteHeader language={language} onToggleLanguage={toggleLanguage} />

      <main className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-8 md:pt-16">
        <h1 className="mb-8 text-[32px] font-medium leading-[1.3] text-ink md:text-[40px]">{t.title}</h1>

        <div className="divide-y divide-line rounded-2xl border border-line bg-card">
          {sections.map((section) => (
            <section key={section.title} className="p-5 md:p-8">
              <h2 className="mb-3 text-lg font-semibold leading-7 text-ink">{section.title}</h2>
              {section.body && <p className="text-[15px] leading-7 text-ink-2">{section.body}</p>}
              {section.list && (
                <ul className="mt-3 list-disc space-y-2 ps-5 text-[15px] leading-7 text-ink-2 marker:text-ink-3">
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
              {section.note && <p className="mt-3 text-[15px] leading-7 text-ink">{section.note}</p>}
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
