/**
 * ============================================================
 *  HAATHI HOME — CENTRAL BRAND & BUSINESS CONFIG
 * ------------------------------------------------------------
 *  This is the ONLY file you need to edit to make the whole
 *  site yours: phone, WhatsApp, email, pricing, testimonials.
 *  Everything marked  // TODO  must be replaced before you go live.
 * ============================================================
 */

export const site = {
  name: 'Haathi Home',
  tagline: 'Next-Gen Plot Viewer',
  legalName: 'Haathi Home Technologies', // TODO: your registered company name
  domain: 'haathihome.com', // TODO: your live domain
  description:
    'Turn your CAD layout into a live, interactive 3D plot viewer. Buyers explore every plot, check availability in real time, and enquire in one tap.',

  /** ---- CONTACT — replace all of these ---- */
  contact: {
    phone: '+91 90000 00000', // TODO
    whatsapp: '919000000000', // TODO: country code + number, digits only, no +
    email: 'hello@haathihome.com', // TODO
    instagram: 'https://instagram.com/haathihome', // TODO
    address: 'Your office address, City, State, India - PIN', // TODO
  },

  /** Prefilled message when a lead taps any WhatsApp button */
  whatsappMessage:
    'Hi Haathi Home! I saw your plot viewer demo and want to know more for my project.',

  /** ---- PRICING ---- one-time build + optional yearly hosting */
  pricing: {
    currency: '₹',
    gstNote: '+ 18% GST',
    plans: [
      {
        id: 'starter',
        name: 'Starter',
        price: '24,999',
        unit: 'one-time / project',
        blurb: 'For a single layout up to 150 plots.',
        popular: false,
        features: [
          'Interactive 2D plot map',
          'Up to 150 plots',
          'Live availability status',
          'Plot search & filters',
          'Mobile + tablet ready',
          'Shareable project link',
          'Delivered in 72 hours',
        ],
      },
      {
        id: 'growth',
        name: 'Growth',
        price: '44,999',
        unit: 'one-time / project',
        blurb: 'Everything a sales team needs to close faster.',
        popular: true,
        features: [
          'Everything in Starter',
          'Unlimited plots + zone grouping',
          '3D / satellite layered view',
          'Live GPS "find me on site"',
          'Photo & video gallery',
          'Brochure + approvals vault',
          'Lead capture with CRM export',
          'Your logo, your colours',
          'Delivered in 48 hours',
        ],
      },
      {
        id: 'enterprise',
        name: 'Enterprise',
        price: 'Custom',
        unit: 'multi-project',
        blurb: 'For developers running many projects at once.',
        popular: false,
        features: [
          'Everything in Growth',
          'Unlimited projects',
          'White-label on your domain',
          'Sales-team logins & roles',
          'Booking & hold workflow',
          'API + CRM integration',
          'Dedicated account manager',
        ],
      },
    ],
    /** Optional recurring line — this is what makes it a real SaaS */
    amc: {
      price: '9,999',
      unit: 'per project / year',
      note: 'Hosting, unlimited inventory updates, backups & support. First year free.',
    },
  },

  /** ---- SOCIAL PROOF ---- TODO: swap for your real clients ---- */
  stats: [
    { value: '3x', label: 'Faster site-visit to booking' },
    { value: '48h', label: 'From CAD file to live link' },
    { value: '60%', label: 'Fewer "is this plot free?" calls' },
    { value: '24/7', label: 'Your layout selling itself' },
  ],

  testimonials: [
    {
      quote:
        'Buyers used to need a site visit just to understand the layout. Now they shortlist 2-3 plots on WhatsApp before they even reach us.',
      name: 'Client Name', // TODO
      role: 'Director, Project Name', // TODO
    },
    {
      quote:
        'Our sales team stopped maintaining that Excel sheet of availability. One update and every broker sees it instantly.',
      name: 'Client Name', // TODO
      role: 'Sales Head, Project Name', // TODO
    },
    {
      quote:
        'We shared the link in our Facebook ads. Enquiry quality jumped because people already knew the plot size and price.',
      name: 'Client Name', // TODO
      role: 'Marketing Head, Project Name', // TODO
    },
  ],
} as const;

export function whatsappLink(message: string = site.whatsappMessage) {
  return `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(message)}`;
}
