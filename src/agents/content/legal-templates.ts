import type { PageContent, SectionContent } from '../models';

const sec = (key: string, heading: string, body: string): SectionContent => ({
  key,
  type: 'about',
  heading,
  body,
});

/**
 * Deterministic legal-page content. Intentionally template-based (not LLM) so
 * the pages never contain hallucinated legal claims. Clearly marked as a
 * starting point the site owner must review.
 *
 * Bracketed placeholders such as [jurisdiction] and [retention period] mark
 * decisions that depend on the owner's business and location and MUST be filled
 * in (or removed) before publication.
 */
export function legalPageContent(
  which: 'privacy' | 'terms',
  brandName: string,
  contactEmail: string,
): PageContent {
  const today = new Date().toISOString().slice(0, 10);

  if (which === 'privacy') {
    return {
      key: 'privacy',
      title: 'Privacy Policy',
      navLabel: 'Privacy Policy',
      metaDescription: `Privacy Policy for ${brandName}.`,
      isHome: false,
      isLegal: true,
      sections: [
        sec(
          'privacy__intro',
          'Privacy Policy',
          `Last updated: ${today}. This Privacy Policy explains how ${brandName} ("we", "us", "our") collects, uses, shares, and protects information when you visit this website, contact us, or otherwise interact with our services. It also describes the choices and rights you have regarding your information. Please read it carefully so you understand our practices. This document is a template provided as a starting point and should be reviewed and adapted by a qualified professional to reflect your actual data practices and the laws that apply to you before it is published.`,
        ),
        sec(
          'privacy__data',
          'Information we collect',
          `We collect information in a few different ways. First, we collect information you provide to us voluntarily, such as your name, email address, and the contents of any message you send when you contact us or fill in a form. Second, when you use the website, certain technical information is collected automatically by your browser or device, which may include your IP address, browser type and version, operating system, referring pages, the pages you view, and the dates and times of your visits. We use this technical data for analytics, to keep the site secure, and to diagnose problems. We do not knowingly collect more information than we need for the purposes described in this policy.`,
        ),
        sec(
          'privacy__cookies',
          'Cookies and similar technologies',
          `Like most websites, we may use cookies and similar technologies (such as local storage and analytics pixels) to make the site function correctly, remember your preferences, and understand how the site is used. Some cookies are strictly necessary for the site to work, while others are optional and used for analytics or performance measurement. You can usually control or disable cookies through your browser settings, although turning some of them off may affect how parts of the site function. Where required by law, we will ask for your consent before setting non-essential cookies.`,
        ),
        sec(
          'privacy__use',
          'How we use information',
          `We use the information we collect to respond to your enquiries and provide the support or information you request, to operate, maintain, and improve the website and its content, to monitor and protect the security and integrity of our systems, to understand how visitors use the site so we can make it better, and to comply with our legal obligations and enforce our terms. We only process your personal information where we have a valid legal basis to do so, such as your consent, our legitimate interests in running the website, or compliance with a legal requirement. We do not sell your personal information.`,
        ),
        sec(
          'privacy__sharing',
          'How we share information',
          `We do not sell or rent your personal information. We may share it in limited circumstances: with trusted service providers who perform functions on our behalf (such as hosting, analytics, and email delivery) and who are only permitted to use it to provide those services to us; where required to comply with applicable law, regulation, legal process, or an enforceable governmental request; to protect the rights, property, or safety of ${brandName}, our users, or others; and in connection with a merger, acquisition, or sale of assets, in which case we will take steps to ensure your information remains protected. Any third parties we work with are expected to maintain appropriate safeguards for your information.`,
        ),
        sec(
          'privacy__retention',
          'Data retention',
          `We keep personal information only for as long as is necessary to fulfil the purposes for which it was collected, including to satisfy any legal, accounting, tax, or reporting requirements, and to resolve disputes or enforce our agreements. When information is no longer needed, we take reasonable steps to delete it or anonymise it. The specific period for which we keep different categories of data is [retention period — to be defined by the site owner based on its business needs and legal obligations].`,
        ),
        sec(
          'privacy__security',
          'How we protect information',
          `We use reasonable administrative, technical, and organisational measures designed to protect personal information against unauthorised access, loss, misuse, or alteration. However, no method of transmission over the internet or method of electronic storage is completely secure, so we cannot guarantee absolute security. You also play a part in keeping your information safe; for example, by using a strong, unique password where accounts are involved and by being careful about the information you choose to share with us.`,
        ),
        sec(
          'privacy__rights',
          'Your rights and choices',
          `Depending on where you live, you may have rights over your personal information, which can include the right to access the information we hold about you, to ask us to correct inaccurate information, to request deletion, to object to or restrict certain processing, to withdraw consent where processing is based on consent, and to request a copy of your information in a portable format. You also have the right to opt out of non-essential cookies and marketing communications. To exercise any of these rights, please contact us at ${contactEmail}, and we will respond in accordance with applicable law. We will not discriminate against you for exercising your rights. If you believe we have not handled your information properly, you may also have the right to lodge a complaint with your local data protection authority.`,
        ),
        sec(
          'privacy__children',
          "Children's privacy",
          `This website is not directed at children, and we do not knowingly collect personal information from children below the age at which consent is required in their jurisdiction. If you believe a child has provided us with personal information, please contact us at ${contactEmail} so we can take appropriate steps to delete it.`,
        ),
        sec(
          'privacy__changes',
          'Changes to this policy',
          `We may update this Privacy Policy from time to time to reflect changes in our practices, technology, or legal requirements. When we make changes, we will revise the "last updated" date at the top of this page, and where the changes are significant we will take additional steps to notify you where appropriate. We encourage you to review this page periodically so you stay informed about how we handle your information.`,
        ),
        sec(
          'privacy__contact',
          'Contact us',
          `If you have any questions, concerns, or requests regarding this Privacy Policy or how we handle your personal information, you can reach us at ${contactEmail}. We will do our best to address your enquiry promptly.`,
        ),
      ],
    };
  }

  return {
    key: 'terms',
    title: 'Terms of Use',
    navLabel: 'Terms of Use',
    metaDescription: `Terms of Use for ${brandName}.`,
    isHome: false,
    isLegal: true,
    sections: [
      sec(
        'terms__intro',
        'Terms of Use',
        `Last updated: ${today}. These Terms of Use ("Terms") govern your access to and use of the website operated by ${brandName} ("we", "us", "our"). By accessing or using the website, you confirm that you have read, understood, and agree to be bound by these Terms and by our Privacy Policy. If you do not agree with any part of these Terms, you should not use the website. This document is a template provided as a starting point and should be reviewed and adapted by a qualified professional to reflect your actual business and the laws that apply to you before it is published.`,
      ),
      sec(
        'terms__use',
        'Acceptable use',
        `You agree to use the website only for lawful purposes and in a way that does not infringe the rights of, restrict, or inhibit anyone else's use of the website. In particular, you agree not to misuse the website by knowingly introducing viruses or other harmful material, not to attempt to gain unauthorised access to the website, the server on which it is stored, or any connected server, computer, or database, and not to disrupt, overload, or interfere with the proper working of the website or any underlying systems. You also agree not to use the website to harvest data, to send unsolicited communications, or to engage in any activity that is fraudulent, deceptive, or otherwise unlawful. We reserve the right to suspend or restrict access to the website if we reasonably believe these Terms have been breached.`,
      ),
      sec(
        'terms__content',
        'Content you submit',
        `If the website allows you to submit content, such as messages, feedback, or form entries, you are responsible for that content and confirm that you have the right to provide it and that it does not infringe the rights of any third party or break any law. By submitting content, you grant us a non-exclusive right to use it as reasonably necessary to operate the website and respond to you. We may remove any content that we consider, at our discretion, to be unlawful, harmful, or in breach of these Terms.`,
      ),
      sec(
        'terms__ip',
        'Intellectual property',
        `Unless otherwise stated, all content on this website, including text, graphics, logos, images, layout, and design, is owned by or licensed to ${brandName} and is protected by intellectual property laws. You may view and use the content for your own personal, non-commercial purposes, but you may not copy, reproduce, republish, distribute, modify, or create derivative works from any part of it without our prior written permission. The ${brandName} name and any associated logos or marks may not be used without our consent. All rights not expressly granted are reserved.`,
      ),
      sec(
        'terms__thirdparty',
        'Third-party links',
        `The website may contain links to third-party websites or resources that are not operated or controlled by us. We provide these links for convenience only and do not endorse and are not responsible for the content, products, services, or practices of any third-party site. Accessing any linked website is done at your own risk, and we encourage you to review the terms and privacy policies of any third party you interact with.`,
      ),
      sec(
        'terms__liability',
        'Disclaimer and limitation of liability',
        `The website and its content are provided on an "as is" and "as available" basis without warranties of any kind, whether express or implied, including but not limited to implied warranties of merchantability, fitness for a particular purpose, accuracy, or non-infringement. We do not warrant that the website will be uninterrupted, error-free, secure, or free of harmful components, or that any information on it is complete or up to date. To the fullest extent permitted by applicable law, ${brandName} will not be liable for any indirect, incidental, special, consequential, or punitive damages, or for any loss of profits, data, or goodwill, arising out of or in connection with your use of, or inability to use, the website. Nothing in these Terms excludes or limits any liability that cannot lawfully be excluded or limited.`,
      ),
      sec(
        'terms__indemnity',
        'Indemnification',
        `You agree to indemnify and hold harmless ${brandName} and its officers, employees, and agents from and against any claims, liabilities, damages, losses, and reasonable expenses, including legal fees, that arise out of or relate to your breach of these Terms or your misuse of the website, to the extent permitted by applicable law.`,
      ),
      sec(
        'terms__changes',
        'Changes to these terms',
        `We may revise these Terms from time to time. When we do, we will update the "last updated" date at the top of this page, and the revised Terms will take effect once they are posted. Your continued use of the website after any change means you accept the updated Terms, so we encourage you to review this page periodically. If you do not agree to a change, you should stop using the website.`,
      ),
      sec(
        'terms__law',
        'Governing law',
        `These Terms, and any dispute or claim arising out of or in connection with them or your use of the website, are governed by and construed in accordance with the laws of [jurisdiction — to be specified by the site owner], and you agree to submit to the exclusive jurisdiction of the courts of that location, except where applicable law gives you the right to bring proceedings elsewhere.`,
      ),
      sec(
        'terms__contact',
        'Contact us',
        `If you have any questions about these Terms of Use, you can contact us at ${contactEmail}.`,
      ),
    ],
  };
}
