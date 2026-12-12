import React from 'react';
import LegalPageLayout, { LegalSection, LegalList } from '../components/LegalPageLayout';

const TermsPage: React.FC = () => {
  return (
    <LegalPageLayout
      eyebrow="Please Read Carefully"
      title="Terms & Conditions"
      subtitle="The terms that govern your use of the Improveaura website, store, and spiritual consultation services."
      lastUpdated="November 2026"
    >
      <LegalSection title="1. Acceptance of Terms">
        <p>
          By accessing or using this website, placing an order, or requesting a consultation, you agree to be
          bound by these Terms & Conditions. If you do not agree with any part of these terms, please discontinue
          use of our website and services.
        </p>
      </LegalSection>

      <LegalSection title="2. Nature of Our Services">
        <p>
          Improveaura offers Islamic spiritual guidance, Taweez, Hikmat products, Istikhara requests, and related
          services rooted in traditional and religious practice. These services are offered in good faith as a form
          of spiritual support and are not a substitute for professional medical, psychological, legal, or financial
          advice. Please see our{' '}
          <a href="/disclaimer" className="text-spirit-700 font-bold underline">
            Disclaimer &amp; Guidance
          </a>{' '}
          page for further detail.
        </p>
      </LegalSection>

      <LegalSection title="3. Orders, Payments & Pricing">
        <p>
          All prices listed on our store are shown in the applicable currency at checkout and may be updated
          without prior notice. Payment must be completed in full before an order is processed. We reserve the
          right to decline or cancel any order due to product unavailability, pricing errors, or suspected
          fraudulent activity.
        </p>
      </LegalSection>

      <LegalSection title="4. Shipping & Delivery">
        <p>
          Delivery timeframes provided at checkout or by our team are estimates only and may vary due to location,
          courier delays, or circumstances beyond our control. We are not liable for delays caused by third-party
          couriers once an order has been dispatched.
        </p>
      </LegalSection>

      <LegalSection title="5. Refunds & Cancellations">
        <p>
          Due to the personalized and spiritual nature of many of our products and consultations, refund requests
          are reviewed on a case-by-case basis. To request a cancellation or refund, please contact us as soon as
          possible after placing your order, including your order details.
        </p>
      </LegalSection>

      <LegalSection title="6. User Accounts & Conduct">
        <p>
          If you create an account on our website, you are responsible for maintaining the confidentiality of your
          login credentials and for all activity under your account. You agree not to misuse our website, attempt
          unauthorized access, or submit false information when placing orders or requesting consultations.
        </p>
      </LegalSection>

      <LegalSection title="7. Intellectual Property">
        <p>
          All content on this website, including text, graphics, logos, product descriptions, and images, is the
          property of Improveaura unless otherwise stated, and may not be copied, reproduced, or distributed
          without our prior written permission.
        </p>
      </LegalSection>

      <LegalSection title="8. Limitation of Liability">
        <p>
          To the fullest extent permitted by law, Improveaura shall not be liable for any indirect, incidental,
          or consequential damages arising from your use of our website, products, or services. Our total liability
          for any claim shall not exceed the amount paid for the relevant order or service.
        </p>
      </LegalSection>

      <LegalSection title="9. Governing Law">
        <p>
          These Terms & Conditions are governed by and construed in accordance with the applicable laws of our
          place of operation, without regard to its conflict of law principles.
        </p>
      </LegalSection>

      <LegalSection title="10. Changes to These Terms">
        <p>
          We may revise these Terms & Conditions from time to time. Continued use of our website after changes are
          posted constitutes your acceptance of the revised terms.
        </p>
      </LegalSection>

      <LegalSection title="11. Contact Us">
        <p>
          For any questions regarding these Terms & Conditions, please contact us at{' '}
          <a href="mailto:Info@improveaura.com" className="text-spirit-700 font-bold underline">
            Info@improveaura.com
          </a>{' '}
          or through our Contact page.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
};

export default TermsPage;
