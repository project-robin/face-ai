import { Link } from 'react-router-dom';
import { CONTACT_EMAIL } from '../config/company';

export function TermsOfServicePage() {
  const sections = [
    {
      title: '1. Acceptance of Terms',
      body: 'By accessing FACE│SCIENT you agree to these Terms of Service and our Privacy Policy. If you do not agree, you must stop using the application. We may update these terms periodically; continued use constitutes acceptance of updates.'
    },
    {
      title: '2. Service Description',
      body: 'FACE│SCIENT analyzes facial imagery to produce aesthetic metrics, insights, and recommendations. The service is informational and should not be used as a medical or diagnostic tool. We reserve the right to modify features, suspend access, or discontinue the service with reasonable notice.'
    },
    {
      title: '3. Eligibility & Account Security',
      body: 'You must be at least 16 years old to create an account. You are responsible for safeguarding your credentials and ensuring they are not shared. Notify us immediately at security@facescient.ai if you suspect unauthorized access.'
    },
    {
      title: '4. User Obligations & Acceptable Use',
      body: 'You agree to upload only content you have rights to, avoid infringing the privacy of others, refrain from reverse engineering or abusing the platform, and comply with all applicable laws. We may suspend accounts engaged in prohibited conduct.'
    },
    {
      title: '5. Intellectual Property',
      body: 'All FACE│SCIENT content, trademarks, and technology are protected by intellectual property laws. You receive a limited, non-transferable license to use the service. Generated reports remain part of your account but the underlying models and analytics remain our property.'
    },
    {
      title: '6. Subscription & Payment',
      body: 'If premium plans are offered, fees and billing intervals will be disclosed during checkout. Charges are non-refundable except where required by law. We may suspend or terminate access for unpaid invoices after reasonable attempts to contact you.'
    },
    {
      title: '7. Disclaimer & Limitation of Liability',
      body: 'The service is provided “as is” without warranties. To the fullest extent permitted by law, FACE│SCIENT is not liable for indirect, incidental, or consequential damages arising from use of the application.'
    },
    {
      title: '8. Indemnification',
      body: 'You agree to indemnify and hold FACE│SCIENT harmless from claims arising out of your content, misuse of the service, or violation of these terms.'
    },
    {
      title: '9. Governing Law & Dispute Resolution',
      body: 'These terms are governed by the laws of the State of California, excluding conflict-of-law principles. Disputes will be resolved in San Francisco County courts or through mutually agreed arbitration. You agree to waive class actions to the extent permitted by law.'
    },
    {
      title: '10. Contact',
      body: `Questions about these terms can be sent to ${CONTACT_EMAIL} or by mail to FACE│SCIENT Legal, 2100 Market Street, Suite 1200, San Francisco, CA 94114.`
    }
  ];

  return (
    <div className="min-h-screen bg-white py-24 px-6">
      <div className="max-w-4xl mx-auto space-y-12">
        <header className="space-y-4 text-center">
          <p className="text-xs uppercase tracking-widest text-neutral-500">Last Updated: October 30, 2025</p>
          <h1 className="text-4xl sm:text-5xl font-normal text-black tracking-tight">Terms of Service</h1>
          <p className="text-base text-neutral-600 max-w-2xl mx-auto">
            These terms govern your access to and use of FACE│SCIENT. Please read them carefully before creating an account or uploading content.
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
              <Link to="/privacy-policy" className="hover:text-black transition-colors">Privacy Policy</Link>
              <Link to="/" className="hover:text-black transition-colors">Home</Link>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
