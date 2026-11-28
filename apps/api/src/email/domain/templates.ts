import type { EmailKind, EmailTemplate } from '@eventloop/shared';

/** Starting points for the composer and the text of the automatic reminder. */
export const DEFAULT_TEMPLATES: Record<EmailKind, EmailTemplate> = {
  invitation: {
    subject: { en: "You're invited: {{eventName}}", sk: 'Pozvánka: {{eventName}}' },
    body: {
      en: "Hi {{firstName}},\n\nWe'd love to see you at {{eventName}} on {{eventDate}} at {{eventVenue}}.\n\nSee the programme and save your spot on the event page.\n\nSee you there!",
      sk: 'Ahoj {{firstName}},\n\nradi ťa uvidíme na podujatí {{eventName}} dňa {{eventDate}} v {{eventVenue}}.\n\nProgram a registráciu nájdeš na stránke podujatia.\n\nUvidíme sa!',
    },
  },
  reminder: {
    subject: {
      en: 'Reminder: {{eventName}} starts soon',
      sk: 'Pripomienka: {{eventName}} sa čoskoro začína',
    },
    body: {
      en: 'Hi {{firstName}},\n\n{{eventName}}, one of your favorite events, starts on {{eventDate}} at {{eventVenue}}.\n\nCheck the schedule and plan your day.',
      sk: 'Ahoj {{firstName}},\n\n{{eventName}}, jedno z tvojich obľúbených podujatí, sa začína {{eventDate}} v {{eventVenue}}.\n\nPozri si program a naplánuj si deň.',
    },
  },
  thanks: {
    subject: { en: 'Thanks for coming to {{eventName}}', sk: 'Ďakujeme za účasť na {{eventName}}' },
    body: {
      en: 'Hi {{firstName}},\n\nThank you for being part of {{eventName}}. We hope you enjoyed it.\n\nSlides, photos and what comes next are on the event page.',
      sk: 'Ahoj {{firstName}},\n\nďakujeme, že si bol(a) súčasťou {{eventName}}. Dúfame, že sa ti páčilo.\n\nPrezentácie, fotky a ďalšie novinky nájdeš na stránke podujatia.',
    },
  },
  custom: {
    subject: { en: 'News from LinkUp', sk: 'Novinky z LinkUp' },
    body: { en: 'Hi {{firstName}},\n\n', sk: 'Ahoj {{firstName}},\n\n' },
  },
};
