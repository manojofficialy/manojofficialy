// ─────────────────────────────────────────────────────────────
//  All the text on the profile lives here.
//  Edit this file, then run:   node scripts/build.js
//  That rebuilds every SVG in assets/ and the README.md.
// ─────────────────────────────────────────────────────────────

module.exports = {
  github: 'manojofficialy',
  name: 'Manoj Kumar',
  city: 'Coimbatore',
  host: 'manoj@coimbatore', // shown in the terminal prompt

  hero: {
    label: 'Manoj Kumar — Full-stack developer — Coimbatore',
    lead: 'I build',
    // these rotate under "I build", in the accent colour
    rotating: ['full-stack web apps', 'Next.js + Supabase products', 'clean, fast interfaces'],
    blurb: [
      'B.Sc IT graduate from Coimbatore. Right now, building React,',
      'Next.js and Supabase apps as a web development intern at Aviontive.',
    ],
    footer: ['Web dev intern @ Aviontive', '10+ projects shipped', 'Open to full-time roles'],
    figureNote: 'Coimbatore, IN',
    photo: 'hero-cat.webp', // transparent background, centred in the panel (my portrait: 'photo.webp', [440, 583])
    photoSize: [630, 689], // pixel width and height of that file
  },
  activityArt: 'activity.gif', // shown on the right of the Activity card

  highlights: [
    { big: 'Aviontive', small: 'Web dev intern · 2026' },
    { big: '10+', small: 'Projects shipped' },
    { big: 'B.Sc IT', small: 'Bharathiar University · 2026' },
    { big: 'CCNA', small: 'Networking' },
  ],

  experience: [
    {
      dates: 'Sep – Dec 2026',
      kind: 'Internship',
      org: 'Aviontive LLP — Coimbatore',
      role: 'Web Development Intern',
      points: [
        'Build full-stack web applications with React.js, Next.js and Supabase, from database schema to deployed UI.',
        'Deploy and manage applications on Linux servers over SSH, using Docker, Coolify and Microsoft Azure Cloud.',
        'Learning Payload CMS and the Frappe ERPNext API to connect client websites with their business data.',
      ],
      tags: ['React.js', 'Next.js', 'Supabase', 'Docker', 'Coolify', 'Azure'],
    },
  ],

  // Use an even number of cards (they sit two per row).
  // link: where the card goes.  linkLabel: 'Live' or 'Repo'.
  projects: [
    {
      slug: 'millwright',
      kicker: 'Client website',
      badge: 'Live',
      title: 'Millwright Groups',
      desc: 'Company website for Millwright Groups, designed, built and shipped to production for a real client.',
      tags: ['HTML', 'CSS', 'JavaScript'],
      icon: 'html',
      link: 'https://millwrightgroups.com/',
      linkLabel: 'Live',
    },
    {
      slug: '1fi-marketplace',
      kicker: 'Fintech · Buy now, pay later',
      badge: 'Live',
      title: '1Fi Marketplace',
      desc: 'Shop now, pay later marketplace: phones, laptops and two-wheelers with search, categories and 0% interest monthly EMI pricing.',
      tags: ['Vite', 'JavaScript', 'Vercel'],
      icon: 'vercel',
      link: 'https://1fi-app-marketplace.vercel.app/',
      linkLabel: 'Live',
    },
    {
      slug: 'ecommerce',
      kicker: 'Full-stack · TypeScript',
      badge: 'Live',
      title: 'E-commerce',
      desc: 'A full-stack online store written in TypeScript: product catalogue, cart and checkout flow, deployed on Vercel.',
      tags: ['TypeScript', 'Next.js', 'Vercel'],
      icon: 'typescript',
      link: 'https://github.com/manojofficialy/Ecommerce-fullstack',
      linkLabel: 'Repo',
    },
    {
      slug: 'food-save',
      kicker: 'MERN · Social good',
      badge: 'Live',
      title: 'Food Save',
      desc: 'Food waste management system that lists surplus food so it reaches people instead of the bin.',
      tags: ['MongoDB', 'Express', 'React', 'Node.js'],
      icon: 'mongodb',
      link: 'https://food-save-project.vercel.app/',
      linkLabel: 'Live',
    },
    {
      slug: 'rhythm-fitness',
      kicker: 'Fitness · Web app',
      badge: 'Live',
      title: 'Rhythm Fitness',
      desc: 'Fitness studio web app with training programs, certified trainer profiles, studio and home workouts, and a free assessment flow.',
      tags: ['Next.js', 'React', 'Vercel'],
      icon: 'nextjs',
      link: 'https://rhythm-fitness-mk.vercel.app/',
      linkLabel: 'Live',
    },
    {
      slug: 'rbac',
      kicker: 'Auth · Access control',
      badge: 'Live',
      title: 'RBAC App',
      desc: 'Role-based access control app: each role sees only the routes and actions it is allowed to use.',
      tags: ['TypeScript', 'Next.js', 'Vercel'],
      icon: 'nextjs',
      link: 'https://github.com/manojofficialy/rbac-app',
      linkLabel: 'Repo',
    },
    {
      slug: 'user-dashboard',
      kicker: 'Dashboard · TypeScript',
      badge: 'Open source',
      title: 'User Dashboard',
      desc: 'User management dashboard with a REST API behind it: list, create, edit and remove users.',
      tags: ['TypeScript', 'React', 'REST API'],
      icon: 'react',
      link: 'https://github.com/manojofficialy/User-Management-Dashboard',
      linkLabel: 'Repo',
    },
    {
      slug: 'erpnext',
      kicker: 'Integration · Python',
      badge: 'Open source',
      title: 'ERPNext API',
      desc: 'Python integration with the Frappe ERPNext API, reading and writing business records from outside the ERP.',
      tags: ['Python', 'Frappe', 'REST API'],
      icon: 'frappe',
      link: 'https://github.com/manojofficialy/Frapee-ERPnext-API',
      linkLabel: 'Repo',
    },
  ],

  // The "About" terminal
  terminal: {
    whoami: "Manoj Kumar  ·  B.Sc IT, Bharathiar University '26  ·  Coimbatore",
    focus: [
      ['full-stack', 'react, next.js, supabase, tailwind'],
      ['backend & data', 'python, flask, node.js, mongodb'],
      ['deploy & cloud', 'linux, docker, coolify, azure'],
    ],
    path: 'diploma in EEE (89%) → B.Sc IT (CGPA 6.31) → web dev intern @ aviontive',
  },

  // icon keys come from scripts/icons.json
  stack: [
    [['html', 'HTML'], ['css', 'CSS'], ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['python', 'Python'], ['react', 'React'], ['nextjs', 'Next.js'], ['tailwind', 'Tailwind CSS'], ['nodejs', 'Node.js'], ['flask', 'Flask']],
    [['supabase', 'Supabase'], ['mongodb', 'MongoDB'], ['mysql', 'MySQL'], ['payload', 'Payload CMS'], ['frappe', 'Frappe ERPNext'], ['docker', 'Docker'], ['coolify', 'Coolify'], ['linux', 'Linux'], ['azure', 'Azure'], ['git', 'Git'], ['vercel', 'Vercel'], ['cisco', 'CCNA']],
  ],

  links: [
    { slug: 'portfolio', label: 'Portfolio', value: 'manoj-kumar-kee1905.vercel.app', href: 'https://manoj-kumar-kee1905.vercel.app/' },
    { slug: 'linkedin', label: 'LinkedIn', value: 'in/manoj-kumar-1819kee05', href: 'https://www.linkedin.com/in/manoj-kumar-1819kee05/' },
    { slug: 'email', label: 'Email', value: 'manojofficialy@gmail.com', href: 'mailto:manojofficialy@gmail.com' },
    { slug: 'instagram', label: 'Instagram', value: '@manojofficialy', href: 'https://instagram.com/manojofficialy' },
  ],

  headers: [
    ['experience', '01', 'Experience', 'Industry'],
    ['work', '02', 'Selected work', 'Shipped'],
    ['about', '03', 'About', 'Background'],
    ['stack', '04', 'Toolbox', 'Daily drivers'],
    ['activity', '05', 'Activity', 'Refreshed nightly'],
    ['connect', '06', 'Say hello', 'Open to work'],
  ],

  footer: { line: 'Thanks for stopping by.', small: 'Open to full-time roles · Coimbatore, India', copyright: '© 2026 Manoj Kumar · All rights reserved' },
};
