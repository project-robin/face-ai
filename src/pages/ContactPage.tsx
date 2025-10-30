import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { submitContactMessage } from '../services/contactService';
import { CONTACT_EMAIL } from '../config/company';

interface FormState {
  name: string;
  email: string;
  subject: string;
  message: string;
  honeypot: string;
}

export function ContactPage() {
  const [formState, setFormState] = useState<FormState>({
    name: '',
    email: '',
    subject: '',
    message: '',
    honeypot: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const updateField = (field: keyof FormState, value: string) => {
    setFormState((prev) => ({ ...prev, [field]: value }));
  };

  const validate = () => {
    if (!formState.name.trim()) {
      return 'Please enter your name.';
    }
    if (!formState.email.trim()) {
      return 'Please enter your email address.';
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formState.email)) {
      return 'Please enter a valid email address.';
    }
    if (!formState.subject.trim()) {
      return 'Please provide a subject for your message.';
    }
    if (!formState.message.trim()) {
      return 'Please write a message.';
    }
    return null;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const validationError = validate();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (formState.honeypot) {
      setSuccessMessage('Message received.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitContactMessage({
        name: formState.name.trim(),
        email: formState.email.trim(),
        subject: formState.subject.trim(),
        message: formState.message.trim(),
        honeypot: formState.honeypot,
      });

      if (response.success) {
        setSuccessMessage(response.message ?? 'Message sent successfully.');
        setFormState({ name: '', email: '', subject: '', message: '', honeypot: '' });
      } else {
        setErrorMessage(response.message ?? 'Unable to send your message. Please try again later.');
      }
    } catch (error) {
      console.error('Contact submission failed:', error);
      setErrorMessage('Unexpected error while sending your message. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white py-24 px-6">
      <div className="max-w-4xl mx-auto grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white border border-neutral-200 rounded-xl p-10 shadow-sm"
        >
          <header className="space-y-4 mb-8">
            <p className="text-xs uppercase tracking-widest text-neutral-500">We are here to help</p>
            <h1 className="text-4xl sm:text-5xl font-normal text-black tracking-tight">Contact FACE│SCIENT</h1>
            <p className="text-base text-neutral-600">
              Share feedback, partnership inquiries, or support questions. We respond to most requests within one business day.
            </p>
          </header>

          <form onSubmit={handleSubmit} className="space-y-6" noValidate>
            {errorMessage && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4" role="alert">
                <p className="text-sm text-red-700">{errorMessage}</p>
              </div>
            )}

            {successMessage && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4" role="status">
                <p className="text-sm text-green-700">{successMessage}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="contact-name" className="block text-sm font-normal text-black mb-2">
                  Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  value={formState.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  required
                  className="w-full border border-neutral-300 rounded-lg px-4 py-3 text-black focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                  placeholder="Jane Doe"
                  autoComplete="name"
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="block text-sm font-normal text-black mb-2">
                  Email
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  value={formState.email}
                  onChange={(event) => updateField('email', event.target.value)}
                  required
                  className="w-full border border-neutral-300 rounded-lg px-4 py-3 text-black focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                  placeholder="you@example.com"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="contact-subject" className="block text-sm font-normal text-black mb-2">
                Subject
              </label>
              <input
                id="contact-subject"
                name="subject"
                type="text"
                value={formState.subject}
                onChange={(event) => updateField('subject', event.target.value)}
                required
                className="w-full border border-neutral-300 rounded-lg px-4 py-3 text-black focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                placeholder="How can we help?"
                autoComplete="off"
              />
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-sm font-normal text-black mb-2">
                Message
              </label>
              <textarea
                id="contact-message"
                name="message"
                value={formState.message}
                onChange={(event) => updateField('message', event.target.value)}
                required
                rows={6}
                className="w-full border border-neutral-300 rounded-lg px-4 py-3 text-black focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent"
                placeholder="Share any details or questions you have."
              />
            </div>

            <div className="hidden" aria-hidden="true">
              <label htmlFor="contact-company">Company</label>
              <input
                id="contact-company"
                name="company"
                type="text"
                value={formState.honeypot}
                onChange={(event) => updateField('honeypot', event.target.value)}
                tabIndex={-1}
                autoComplete="off"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-black text-white py-3 rounded-lg font-normal hover:bg-neutral-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </motion.section>

        <motion.aside
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="space-y-8"
        >
          <div className="border border-neutral-200 rounded-xl p-8 bg-neutral-50">
            <h2 className="text-2xl font-normal text-black mb-4">Direct Email</h2>
            <p className="text-base text-neutral-600 mb-4">
              Prefer email? Reach us anytime at
            </p>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="inline-flex items-center gap-2 text-base font-normal text-black hover:text-sage-100 transition-colors"
            >
              {CONTACT_EMAIL}
            </a>
          </div>

          <div className="border border-neutral-200 rounded-xl p-8">
            <h2 className="text-2xl font-normal text-black mb-4">Support Hours</h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Monday – Friday, 9:00 AM to 6:00 PM PT.
              <br />
              We monitor urgent issues around the clock.
            </p>
          </div>

          <div className="border border-neutral-200 rounded-xl p-8">
            <h2 className="text-2xl font-normal text-black mb-4">Security & Privacy</h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              FACE│SCIENT follows rigorous privacy practices. Avoid sharing sensitive health or financial data in your message. Visit our
              {' '}<Link to="/privacy-policy" className="text-black hover:text-sage-100 transition-colors">Privacy Policy</Link> for details.
            </p>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
