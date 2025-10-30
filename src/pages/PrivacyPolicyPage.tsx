import { Link } from 'react-router-dom';
import { CONTACT_EMAIL } from '../config/company';

export function PrivacyPolicyPage() {
  const sections = [
    {
      title: '1. Overview',
      body: 'FACE│SCIENT provides AI-assisted facial analysis to help users understand aesthetic metrics. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use the FACE│SCIENT web application and related services.'
    },
    {
      title: '2. Information We Collect',
      body: 'We collect account details (email, name), profile inputs (demographics, goals), uploaded media, generated reports, device metadata, and usage analytics. When you authenticate with Google, we receive your Google account identifier, email, and profile picture subject to your consent.'
    },
    {
      title: '3. How We Use Information',
      body: 'Information is used to create and secure your account, deliver facial analysis, personalize recommendations, maintain service quality, improve models, and comply with legal requirements. Aggregated insights may be used for feature improvements but will not identify you individually.'
    },
    {
      title: '4. Data Sharing & Disclosure',
      body: 'We do not sell personal information. We share data with trusted infrastructure providers (Supabase, Vercel, Google Cloud) bound by data processing agreements. We may disclose data when required by law, to protect rights, investigate abuse, or during business transfers with appropriate safeguards.'
    },
    {
      title: '5. Retention & Security',
      body: 'Account and report data are retained while your account remains active or as needed for legitimate business and legal purposes. We apply encryption in transit, role-based access, audit trails, and rate limiting. Deleting your account removes associated reports from active systems within 30 days except where retention is legally required.'
    },
    {
      title: '6. Your Rights',
      body: 'Depending on your jurisdiction, you may request access, correction, deletion, restriction, or portability of your personal data. You can manage email preferences or revoke Google access from your Google account security settings. Contact us to exercise additional rights or appeal automated decisions.'
    },
    {
      title: '7. International Transfers',
      body: 'We process data in the United States and other regions where our providers operate. When transferring data internationally, we rely on Standard Contractual Clauses or equivalent safeguards to ensure adequate protection.'
    },
    {
      title: '8. Children’s Privacy',
      body: 'FACE│SCIENT is not directed to individuals under 16. We do not knowingly collect data from minors. If we learn that data has been provided by a minor without guardian consent, we will remove it promptly.'
    },
    {
      title: '9. Updates to This Policy',
      body: 'We may revise this Privacy Policy to reflect operational, legal, or regulatory changes. Material updates will be posted here with an updated “Last Updated” date, and we may notify you through email or in-app messaging.'
    },
    {
      title: '10. Contact',
      body: `For privacy inquiries, data subject requests, or security concerns, email ${CONTACT_EMAIL} or write to FACE│SCIENT Privacy, 2100 Market Street, Suite 1200, San Francisco, CA 94114.`
    }
  ];

  return (
    <div className="min-h-screen bg-white py-24 px-6">
      <div className="max-w-4xl mx-auto space-y-12">
        <header className="space-y-4 text-center">
          <p className="text-xs uppercase tracking-widest text-neutral-500">Last Updated: October 30, 2025</p>
          <h1 className="text-4xl sm:text-5xl font-normal text-black tracking-tight">Privacy Policy</h1>
          <p className="text-base text-neutral-600 max-w-2xl mx-auto">
            Your privacy matters. This statement details how FACE│SCIENT handles personal data across authentication, analysis, and reporting workflows.
          </p>
        </header>

        <main className="space-y-10">
          {sections.map((section) => (
            <section key={section.title} className="space-y-4">
              <h2 className="text-2xl font-normal text-black">{section.title}</h2>
              <p className="text-base leading-relaxed text-neutral-700">{section.body}</p>
            </section>
          ))}
        </main>

        <footer className="pt-8 border-t border-neutral-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-sm text-neutral-600">
            <span>© 2025 FACE│SCIENT. All rights reserved.</span>
            <div className="flex gap-4">
              <Link to="/terms-of-service" className="hover:text-black transition-colors">Terms of Service</Link>
              <Link to="/" className="hover:text-black transition-colors">Home</Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
