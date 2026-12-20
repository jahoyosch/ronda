// English translation. The Spanish text is the reference version.
import type { LegalSet } from './types';

const en: LegalSet = {
  draft: 'Draft: the operator details are missing. Do not publish yet.',
  updated: 'Last updated',
  back: 'Back to the home page',
  other: { terms: 'Terms of use', privacy: 'Privacy policy' },
  terms: {
    title: 'Terms of use',
    intro:
      'These terms set out the rules for using Ronda, a free service for collaborative boards. By creating a board or writing on one, you accept them. If you do not agree, please do not use the service.',
    sections: [
      { h: 'Who provides the service', body: ['Ronda is provided by {operator} ("we"). You can write to us at {email}.'] },
      {
        h: 'What Ronda is',
        body: [
          'Ronda lets you create real-time note boards without an account. Each board opens with a secret link. Anyone who has the link can get in with the permission that link grants (edit or read only), so treat it like a password.',
          'The service is free and shows no ads. We may change, limit or stop offering features, or the whole service. If we decide to shut it down, we will announce it on this site at least 30 days in advance whenever possible, so you can export your boards.'
        ]
      },
      {
        h: 'Minimum age',
        body: [
          'You must be at least 14, or the minimum age required by the law of your country if higher, or use Ronda with the permission and supervision of a parent or guardian.',
          'If you use Ronda with minors (for example, in a class), you are responsible for appropriate use and for not asking them for unnecessary personal data, such as full names, contact details or sensitive information.'
        ]
      },
      {
        h: 'Your content',
        body: [
          'What you write on Ronda is yours. You only give us the permission needed to store it, copy it technically and show it to people who have the board link, while the board exists. We do not use your content for advertising, we do not sell it and we do not use it to train artificial intelligence models.',
          'You are responsible for what you post and for having the right to post it. We recommend not writing sensitive data (health, bank details, passwords, ID documents) or other people’s personal data without their permission.'
        ]
      },
      {
        h: 'Prohibited uses',
        body: [
          'You may not use Ronda to:',
          [
            'post illegal content, including child sexual abuse material, threats, harassment, or incitement to hatred or violence;',
            'infringe copyright, trademarks, privacy or any other third-party rights;',
            'spread malware, phishing, scams or spam;',
            'attack, overload, abusively automate or try to get around the limits and security of the service;',
            'access boards whose link was not given to you.'
          ],
          'We may delete boards or notes, or block access, when we receive a well-founded notice or detect use that breaks these terms or the law. We do not review boards in general, because they are private.'
        ]
      },
      {
        h: 'Reporting content',
        body: [
          'If you see illegal content on Ronda or content that infringes your rights, write to {email} with the board link (the read-only one is fine) and an explanation. We will review it as soon as possible and tell you what we decided.'
        ]
      },
      {
        h: 'Retention and deletion',
        body: [
          'Whoever creates a board can delete it at any time. Deleted notes and boards stay in the trash for 30 days and are then removed. Boards with no activity for 6 months are deleted automatically. Export anything you want to keep: we cannot guarantee that a deleted board can be recovered.'
        ]
      },
      {
        h: 'No warranties',
        body: [
          'Ronda is offered free of charge "as is" and "as available". We do our best to keep it working well and securely, but we do not guarantee that it will always be available, error-free or that no content will be lost. Do not use Ronda as the only place where you keep important information.'
        ]
      },
      {
        h: 'Liability',
        body: [
          'To the extent permitted by law, we are not liable for indirect damages, loss of profits or loss of data arising from use of the service, or for content posted by other people. Nothing in these terms limits your statutory rights as a consumer or our liability where the law does not allow it to be limited.'
        ]
      },
      {
        h: 'Brand and code',
        body: [
          'The Ronda name, its logo and the design of the service belong to us. These terms do not give you any right to use them beyond normal use of the service. Retrospective templates are common techniques that belong to no one exclusively.'
        ]
      },
      {
        h: 'Changes and governing law',
        body: [
          'We may update these terms. We will publish the new version here with its date and, if the change is significant, announce it on the home page. Continuing to use Ronda afterwards means you accept the new version.',
          'These terms are governed by the laws of {country}. If you live in another country, the mandatory consumer protection rules of your country of residence also protect you.'
        ]
      }
    ]
  },
  privacy: {
    title: 'Privacy policy',
    intro:
      'Ronda is built to need very little data: no accounts, no cookies, no analytics and no ads. This page explains what data is processed, why, for how long and what rights you have.',
    sections: [
      { h: 'Controller', body: ['The data controller is {operator}, located at {address}, phone {phone}. For any privacy matter, write to {email}.'] },
      {
        h: 'What data we process',
        body: [
          [
            'Board content: title, columns, notes, votes, actions and owners, and the name you choose to show (it can be a nickname; Ronda suggests a random one). Only people with the board link can see it.',
            'Technical connection data: your IP address and browser data reach our infrastructure provider when the site loads. We do not store your IP in boards. The provider’s technical logs are kept for a few days, at most 7, to fix errors and stop abuse.',
            'Data stored in your browser (local storage, not cookies): the "My boards" list with its links, your name on each board and your language. It stays on your device and you can delete it from Ronda or from your browser settings.',
            'Bot check: if enabled, Cloudflare Turnstile is used when you create a board. It analyses technical browser signals to tell people from automated programs.'
          ],
          'We do not ask for your email, phone number or password, and we do not use cookies, pixels, analytics or advertising tools.',
          'Public counter on the home page: we add up how many boards, notes and votes are created and how many distinct participants join, without storing text, IP addresses or anything that identifies a board or a person. Only the totals are kept.'
        ]
      },
      {
        h: 'Why and on what basis',
        body: [
          [
            'Providing the service you ask for (storing and syncing your board): necessary to perform the service.',
            'Keeping the service secure, preventing abuse and fixing errors: legitimate interest in the service working and not being used unlawfully.',
            'Handling your requests, reports and legal obligations: legal obligation and legitimate interest.'
          ],
          'We do not sell or share your data for advertising, we do not build profiles and we do not make automated decisions about you.'
        ]
      },
      {
        h: 'Who else processes the data',
        body: [
          'We use Cloudflare, Inc. as a processor to host the site and boards (Workers and Durable Objects) and, if enabled, for the Turnstile check. Cloudflare may process data outside your country, including in the United States, under safeguards such as the EU-U.S. Data Privacy Framework and standard contractual clauses. You can read its policy at cloudflare.com/privacypolicy.',
          'We will only hand data to authorities when a law or a valid order requires us to.'
        ]
      },
      {
        h: 'How long',
        body: [
          [
            'Boards: until whoever created them deletes them, plus 30 days in the trash; or 6 months after their last activity.',
            'Deleted notes: 30 days in the trash.',
            'Provider technical logs: at most 7 days.',
            'Data in your browser: until you delete it.',
            'Emails you send us: as long as needed to handle them and at most 2 years.'
          ]
        ]
      },
      {
        h: 'Your rights',
        body: [
          'You can know, access, update, correct and delete your data, object to or restrict its processing, ask for portability and withdraw consent where applicable.',
          'Since there are no accounts, we cannot tell which notes are yours unless you give us the board link. The fastest way is to act yourself: you can edit or delete your notes, the facilitator can delete the whole board and anyone can export it. If you need help, write to {email} with the board link and what you want to do.',
          'We answer enquiries within 10 business days and complaints within 15 business days. If you are not satisfied, you can complain to the data protection authority of your country: in Colombia, the Superintendencia de Industria y Comercio; in the European Union, your national authority; in Brazil, the ANPD.'
        ]
      },
      {
        h: 'Children',
        body: [
          'Ronda is not aimed at children under 14 and we do not ask for data that identifies them. If you think a child has given us personal data, write to us and we will delete it.'
        ]
      },
      {
        h: 'Security',
        body: [
          'Everything travels encrypted over HTTPS. Links use random 128-bit keys kept in the part of the address that does not reach the server in normal requests. While notes are hidden, the server does not send their text to other people. Even so, no system is infallible: do not write anything you would not want someone with the link to see.'
        ]
      },
      {
        h: 'California residents',
        body: [
          'We do not sell or share personal information as defined by the CCPA, and we do not use it for targeted advertising. You can exercise your rights of access and deletion as explained above.'
        ]
      },
      {
        h: 'Changes',
        body: [
          'If we change this policy, we will publish the new version here with its date. If the change expands the data we process, we will announce it on the home page before applying it.'
        ]
      }
    ]
  }
};

export default en;
