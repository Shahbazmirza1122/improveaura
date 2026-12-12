import React from 'react';
import LegalPageLayout, { LegalSection, LegalList } from '../components/LegalPageLayout';

const PrivacyPolicyPage: React.FC = () => {
  return (
    <LegalPageLayout
      eyebrow="Your Trust Matters"
      title="Privacy Policy"
      subtitle="How Improveaura collects, uses, and protects your information when you use our website and services."
      lastUpdated="November 2026"
    >
      <LegalSection title="1. Introduction">
        <p>
          Improveaura ("we", "us", "our") respects your privacy and is committed to protecting the personal
          information you share with us through our website, store, consultation forms, and WhatsApp channels.
          This Privacy Policy explains what information we collect, why we collect it, and how it is used.
        </p>
      </LegalSection>

      <LegalSection title="2. Information We Collect">
        <p>We may collect the following types of information:</p>
        <LegalList
          items={[
            'Contact details such as your name, email address, phone number, and WhatsApp number.',
            'Order information, including billing and shipping details, when you purchase a product or service.',
            'Consultation details you share with us for Istikhara, Rohani Ilaj, or other spiritual guidance requests.',
            'Account information if you register for a dashboard, such as your login credentials and order history.',
            'Usage data such as pages visited and device/browser information, collected automatically to improve our site.',
          ]}
        />
      </LegalSection>

      <LegalSection title="3. How We Use Your Information">
        <p>We use the information we collect to:</p>
        <LegalList
          items={[
            'Process and deliver your orders and spiritual consultation requests.',
            'Respond to your enquiries via contact form, email, or WhatsApp.',
            'Send order updates, appointment confirmations, and important account notices.',
            'Improve our website, products, and services based on how they are used.',
            'Meet legal and regulatory obligations where applicable.',
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Cookies & Tracking">
        <p>
          Our website may use cookies and similar technologies to remember your preferences (such as language),
          keep you signed in, and understand how visitors use our site. You can control or disable cookies through
          your browser settings, though some features may not work as intended without them.
        </p>
      </LegalSection>

      <LegalSection title="5. Third-Party Services">
        <p>
          We work with trusted third parties to operate our services, including secure database hosting, payment
          processing for orders, and messaging platforms such as WhatsApp for direct communication. These providers
          only receive the information necessary to perform their function and are expected to handle it securely.
        </p>
      </LegalSection>

      <LegalSection title="6. Data Security">
        <p>
          We take reasonable technical and organizational measures to protect your personal information from
          unauthorized access, alteration, disclosure, or loss. However, no method of transmission or storage over
          the internet is completely secure, and we cannot guarantee absolute security.
        </p>
      </LegalSection>

      <LegalSection title="7. Your Rights & Choices">
        <p>
          You may request access to, correction of, or deletion of your personal information at any time by
          contacting us. You may also opt out of non-essential communications, such as promotional messages,
          while still receiving order-related updates.
        </p>
      </LegalSection>

      <LegalSection title="8. Children's Privacy">
        <p>
          Our services are intended for adults seeking spiritual guidance and products. We do not knowingly collect
          personal information from children under 13 years of age.
        </p>
      </LegalSection>

      <LegalSection title="9. Changes to This Policy">
        <p>
          We may update this Privacy Policy from time to time to reflect changes in our practices or for legal
          reasons. The "Last updated" date at the top of this page indicates when it was last revised.
        </p>
      </LegalSection>

      <LegalSection title="10. Contact Us">
        <p>
          If you have any questions about this Privacy Policy or how your information is handled, please reach out
          to us at{' '}
          <a href="mailto:Info@improveaura.com" className="text-spirit-700 font-bold underline">
            Info@improveaura.com
          </a>{' '}
          or through our Contact page.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
};

export default PrivacyPolicyPage;
