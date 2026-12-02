export interface InfoSection {
  heading: string;
  body: string;
}

export interface InfoPage {
  title: string;
  lead: string;
  sections: InfoSection[];
  showContact?: boolean;
}

/**
 * Static copy only. Legal pages should be reviewed by the business owner and
 * legal counsel before launch.
 */
export const INFO_PAGES: Record<string, InfoPage> = {
  about: {
    title: 'About Value Odisha',
    lead: 'Your Property. Your Value.',
    sections: [
      {
        heading: 'Who we are',
        body: 'Value Odisha helps buyers and investors find plots, apartments and duplexes across Odisha, with clear information and local guidance.',
      },
      {
        heading: 'How we work',
        body: 'We list properties with the details provided by our team. Documentation status is shown as verified, pending or not verified, exactly as recorded by us, and we encourage every buyer to carry out their own checks before purchase.',
      },
    ],
  },
  contact: {
    title: 'Contact us',
    lead: 'Tell us how we can help with your property search.',
    sections: [],
    showContact: true,
  },
  privacy: {
    title: 'Privacy policy',
    lead: 'How we handle your information.',
    sections: [
      {
        heading: 'What we collect',
        body: 'When you send an enquiry we collect your name, mobile number and any requirements you choose to share.',
      },
      {
        heading: 'How we use it',
        body: 'We use your details to respond to your enquiry and to suggest relevant properties. We only send WhatsApp property alerts if you have opted in, and you can ask us to stop at any time.',
      },
      {
        heading: 'Who can see it',
        body: 'Customer contact details are never shown on the public website. They are available only to authorised Value Odisha staff.',
      },
    ],
  },
  terms: {
    title: 'Terms and conditions',
    lead: 'Please read these terms before using the website.',
    sections: [
      {
        heading: 'Property information',
        body: 'Property details, prices and availability are provided in good faith and may change. All listings are subject to confirmation by Value Odisha.',
      },
      {
        heading: 'Documentation',
        body: 'A documentation status of "verified" means our team has recorded that review. It is not legal advice, and buyers should independently verify title and approvals.',
      },
      {
        heading: 'Communication',
        body: 'By submitting an enquiry you agree that we may contact you about it. Promotional WhatsApp messages are sent only with your explicit consent.',
      },
    ],
  },
};
