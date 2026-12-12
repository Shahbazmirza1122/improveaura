import React from 'react';
import LegalPageLayout, { LegalSection } from '../components/LegalPageLayout';

const DisclaimerPage: React.FC = () => {
  return (
    <LegalPageLayout
      eyebrow="Important Guidance"
      title="Disclaimer & Guidance"
      subtitle="Please read this page carefully to understand the nature and limits of the spiritual services and products we offer."
      lastUpdated="November 2026"
    >
      <LegalSection title="1. General Disclaimer">
        <p>
          The information, products, and services provided by Improveaura are offered for spiritual and
          educational purposes, rooted in Islamic tradition. While we strive for accuracy and sincerity in
          everything we share, we make no guarantees as to specific outcomes.
        </p>
      </LegalSection>

      <LegalSection title="2. Spiritual Guidance, Not Professional Advice">
        <p>
          Our Rohani Ilaj, Istikhara, Taweez, and related consultations are a form of spiritual support and are
          not a substitute for professional medical, psychological, legal, or financial advice. If you are
          experiencing a medical or mental health concern, please consult a qualified healthcare professional.
        </p>
      </LegalSection>

      <LegalSection title="3. No Guaranteed Outcomes">
        <p>
          Spiritual matters are ultimately in the hands of Allah (SWT). We offer guidance, duas, and remedies in
          good faith and with sincerity, but we cannot promise or guarantee any specific result, timeline, or
          outcome from any service, product, or consultation.
        </p>
      </LegalSection>

      <LegalSection title="4. Product Disclaimer">
        <p>
          Hikmat medicines, herbal remedies, and similar products offered on our store are based on traditional
          practice and are not intended to diagnose, treat, cure, or prevent any disease. Please consult a
          qualified physician before using any product if you have an existing medical condition, are pregnant, or
          are taking other medication.
        </p>
      </LegalSection>

      <LegalSection title="5. Accuracy of Information">
        <p>
          We make every effort to keep the information on our website accurate and up to date, including product
          descriptions, blog content, and service details. However, we do not warrant that all content is complete,
          current, or error-free at all times.
        </p>
      </LegalSection>

      <LegalSection title="6. External Links">
        <p>
          Our website may contain links to third-party websites or resources for your convenience. We are not
          responsible for the content, accuracy, or practices of any external sites linked from our platform.
        </p>
      </LegalSection>

      <LegalSection title="7. Contact Us">
        <p>
          If you have any questions about this Disclaimer or would like further clarification before requesting a
          service, please reach out to us at{' '}
          <a href="mailto:Info@improveaura.com" className="text-spirit-700 font-bold underline">
            Info@improveaura.com
          </a>{' '}
          or through our Contact page.
        </p>
      </LegalSection>
    </LegalPageLayout>
  );
};

export default DisclaimerPage;
